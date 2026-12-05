#include <iostream>
#include <arpa/inet.h>
#include <unistd.h>
#include <cstring>
#include <string>
#include <sys/socket.h>


using namespace std;

// Caesar encryption for transmitted messages
string caesarEncrypt(const string& message)
{
    string result = message;

    for (int i = 0; result[i] != '\0'; i++)
    {
        if (result[i] >= 'A' && result[i] <= 'Z')
            result[i] = 'A' + (result[i] - 'A' + 3) % 26;

        else if (result[i] >= 'a' && result[i] <= 'z')
            result[i] = 'a' + (result[i] - 'a' + 3) % 26;
    }

    return result;
}

// Caesar decryption for received messages
string caesarDecrypt(const string& message)
{
    string result = message;

    for (int i = 0; result[i] != '\0'; i++)
    {
        if (result[i] >= 'A' && result[i] <= 'Z')
            result[i] = 'A' + (result[i] - 'A' - 3 + 26) % 26;

        else if (result[i] >= 'a' && result[i] <= 'z')
            result[i] = 'a' + (result[i] - 'a' - 3 + 26) % 26;
    }

    return result;
}

// Send a message to the Node.js bridge
bool sendBridgeLine(int bridge_socket, const string& message)
{
    string data = caesarEncrypt(message) + "\n";
    size_t sent = 0;

    while (sent < data.length())
    {
        ssize_t bytes = send(
            bridge_socket,
            data.c_str() + sent,
            data.length() - sent,
            0
        );

        if (bytes <= 0)
            return false;

        sent += bytes;
    }

    return true;
}

// Receive a message from the Node.js bridge
bool receiveBridgeLine(int bridge_socket, string& message)
{
    message.clear();
    char ch;

    while (message.length() < 4096)
    {
        ssize_t bytes = recv(bridge_socket, &ch, 1, 0);

        if (bytes <= 0)
            return false;

        if (ch == '\n')
            break;

        if (ch != '\r')
            message += ch;
    }

    message = caesarDecrypt(message);
    return true;
}

// Send a complete fixed-size buffer
bool sendBuffer(int socket_fd, const char* data, size_t length)
{
    size_t totalSent = 0;

    while (totalSent < length)
    {
        ssize_t bytes = send(
            socket_fd,
            data + totalSent,
            length - totalSent,
            0
        );

        if (bytes <= 0)
            return false;

        totalSent += bytes;
    }

    return true;
}

// Send an encrypted message
bool sendEncrypted(int socket_fd, const string& message)
{
    if (message.length() > 1024)
        return false;

    string encrypted = caesarEncrypt(message);

    char outgoing[1025] = {};
    memcpy(outgoing, encrypted.c_str(), encrypted.length());

    return sendBuffer(socket_fd, outgoing, sizeof(outgoing));
}

// Receive and decrypt a message
bool receiveEncrypted(
    int socket_fd,
    string& message,
    string& encrypted)
{
    char incoming[1025] = {};
    size_t totalReceived = 0;

    while (totalReceived < sizeof(incoming))
    {
        ssize_t bytes = recv(
            socket_fd,
            incoming + totalReceived,
            sizeof(incoming) - totalReceived,
            0
        );

        if (bytes <= 0)
            return false;

        totalReceived += bytes;
    }

    encrypted = incoming;
    message = caesarDecrypt(encrypted);

    return true;
}

int main()
{
   

    ///////////////////////// COMMON PART IN BOTH CLIENT AND SERVER //////////////////////////

    // Define a general socket (no children sockets in the client, they are only for servers).
    int socket_fd = socket(AF_INET, SOCK_STREAM, 0); //use IPv4 and TCP (not UDP).

    // Define the IP address that this socket is tied to (it is tied to the same IP as
    // this machine, so no need to state its IP explicitly but AF_INET means to use IPv4)
    struct sockaddr_in address{};
    address.sin_family = AF_INET;        // Use IPv4
    address.sin_port = htons(8080);        // this is the listener port
    address.sin_addr.s_addr = INADDR_ANY;    // Means we are listening to connections from ANY foreign address
    int addrlen = sizeof(address);

    //////////////////////////////////////////////////////////////////////////////////////////


    bind(socket_fd, (struct sockaddr*)&address, addrlen);    // Tie the general socket, to the address.

    listen(socket_fd, 3);        // Listen (wait for connection to up to 3 clients at once)

    cout << "Server waiting for connection..." << endl;

    int new_socket = accept(socket_fd, nullptr, nullptr);    // Accept the connection and create a child socket per this connection.


    // Connect to the Node.js bridge
    int bridge_socket = socket(AF_INET, SOCK_STREAM, 0);

    sockaddr_in bridgeAddress{};
    bridgeAddress.sin_family = AF_INET;
    bridgeAddress.sin_port = htons(4001);
    inet_pton(AF_INET, "172.19.240.1", &bridgeAddress.sin_addr);

    if (connect(bridge_socket,
        (struct sockaddr*)&bridgeAddress,
        sizeof(bridgeAddress)) < 0)
    {
        cout << "Node.js bridge connection failed." << endl;
        close(bridge_socket);
        close(new_socket);
        close(socket_fd);
        return 1;
    }

    // PSK Authentication
    bool loggedIn = false;

    string userId;
    string username;
    string role;
    string permissions;
    string bridgeReply;

    // Alternating communication
    while (true)
    {
        string clientMessage;
        string encryptedClientMessage;

        if (!receiveEncrypted(
                new_socket,
                clientMessage,
                encryptedClientMessage))
            break;

        if (clientMessage == "exit" || clientMessage == "bye")
            break;

        // LOGIN command
        if (clientMessage == "LOGIN")
        {
            if (loggedIn)
            {
                sendEncrypted(new_socket, "Already logged in");
                continue;
            }

            // Start login with Node.js
            if (!sendBridgeLine(bridge_socket, "LOGIN") ||
                !receiveBridgeLine(bridge_socket, bridgeReply))
                break;

            if (bridgeReply != "USERNAME")
            {
                sendEncrypted(new_socket, "Login service unavailable");
                continue;
            }

            // Ask client for username
            sendEncrypted(new_socket, "Enter username:");

            string enteredUsername;
            string encryptedInput;

            if (!receiveEncrypted(new_socket, enteredUsername, encryptedInput))
                break;

            // Send username to Node.js
            if (!sendBridgeLine(bridge_socket, enteredUsername) ||
                !receiveBridgeLine(bridge_socket, bridgeReply))
                break;

            if (bridgeReply != "PASSWORD")
            {
                sendEncrypted(new_socket, "Login failed");
                continue;
            }

            // Ask client for password
            sendEncrypted(new_socket, "Enter password:");

            string enteredPassword;

            if (!receiveEncrypted(new_socket, enteredPassword, encryptedInput))
                break;

            // Verify password through Node.js
            if (!sendBridgeLine(bridge_socket, enteredPassword) ||
                !receiveBridgeLine(bridge_socket, bridgeReply))
                break;

            if (bridgeReply == "LOGIN_FAIL")
            {
                if (!receiveBridgeLine(bridge_socket, bridgeReply))
                    break;

                sendEncrypted(new_socket, "Invalid username or password");
                continue;
            }

            // Read the returned user details and permissions
            size_t p1 = bridgeReply.find('|');
            size_t p2 = bridgeReply.find('|', p1 + 1);
            size_t p3 = bridgeReply.find('|', p2 + 1);
            size_t p4 = bridgeReply.find('|', p3 + 1);

            if (bridgeReply.compare(0, 9, "LOGIN_OK|") != 0 ||
                p1 == string::npos || p2 == string::npos ||
                p3 == string::npos || p4 == string::npos)
            {
                sendEncrypted(new_socket, "Login failed");
                continue;
            }

            userId = bridgeReply.substr(p1 + 1, p2 - p1 - 1);
            username = bridgeReply.substr(p2 + 1, p3 - p2 - 1);
            role = bridgeReply.substr(p3 + 1, p4 - p3 - 1);
            permissions = bridgeReply.substr(p4 + 1);

            loggedIn = true;

            sendEncrypted(new_socket, "Login successful");

            cout << "Client authenticated: "
                 << username << " (" << role << ")" << endl;

            continue;
        }

        // LOGOUT command
        if (clientMessage == "LOGOUT")
        {
            if (loggedIn)
            {
                if (!sendBridgeLine(bridge_socket, "LOGOUT") ||
                    !receiveBridgeLine(bridge_socket, bridgeReply))
                    break;

                loggedIn = false;
                userId.clear();
                username.clear();
                role.clear();
                permissions.clear();

                sendEncrypted(new_socket, "Logged out successfully");
            }
            else
            {
                sendEncrypted(new_socket, "You must LOGIN first");
            }

            continue;
        }

        // Prevent communication before login
        if (!loggedIn)
        {
            sendEncrypted(new_socket, "You must LOGIN first");
            continue;
        }

 // Save the client message in PostgreSQL through Node.js
if (!sendBridgeLine(bridge_socket, "SEND") ||
    !receiveBridgeLine(bridge_socket, bridgeReply))
    break;

if (bridgeReply != "MESSAGE_TEXT")
{
    sendEncrypted(new_socket, "Message not saved: " + bridgeReply);
    continue;
}

// Send the actual message to Node.js
if (!sendBridgeLine(bridge_socket, clientMessage) ||
    !receiveBridgeLine(bridge_socket, bridgeReply))
    break;

if (bridgeReply.compare(0, 8, "SEND_OK|") != 0)
{
    sendEncrypted(new_socket, "Message could not be saved");
    continue;
}

cout << "Message saved in PostgreSQL. ID: "
     << bridgeReply.substr(8) << endl;

        cout << "Client encrypted: "
             << encryptedClientMessage << endl;

        cout << "Client decrypted: "
             << clientMessage << endl;

        string message;

        while (true)
        {
            cout << "Server: ";
            getline(cin, message);

            if (message.length() <= 1024)
                break;

            cout << "Message is too long. Message denied." << endl;
        }

        string encryptedOutgoing = caesarEncrypt(message);

        cout << "Server encrypted: "
             << encryptedOutgoing << endl;

        cout << "Server decrypted: "
             << message << endl;

        if (!sendEncrypted(new_socket, message))
            break;

        if (message == "exit" || message == "bye")
            break;
    }

    close(bridge_socket);
    close(new_socket);
    close(socket_fd);

    return 0;
}
