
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
    sockaddr_in serverAddress{};
    serverAddress.sin_family = AF_INET;
    serverAddress.sin_port = htons(8080);
    serverAddress.sin_addr.s_addr = htonl(INADDR_LOOPBACK);

    //////////////////////////////////////////////////////////////////////////////////////////



    // sending connection request
    connect(socket_fd, (struct sockaddr*)&serverAddress, sizeof(serverAddress));

    bool loggedIn = false;

    // Alternating communication
    while (true)
    {
        // Sending data
        string message;

        while (true)
        {
            cout << "Client: ";
            getline(cin, message);

            if (message.length() <= 1024)
                break;

            cout << "Message is too long. Message denied." << endl;
        }

        if (!sendEncrypted(socket_fd, message))
            break;

        if (message == "exit" || message == "bye")
            break;

        string incoming;
        string encryptedIncoming;

        // LOGIN command
        if (message == "LOGIN")
        {
            if (!receiveEncrypted(
                    socket_fd,
                    incoming,
                    encryptedIncoming))
                break;

            cout << "Server: " << incoming << endl;

            // Ask for username
            if (incoming != "Enter username:")
                continue;

            string username;

            cout << "Username: ";
            getline(cin, username);

            if (!sendEncrypted(socket_fd, username))
                break;

            // Receive password prompt
            if (!receiveEncrypted(
                    socket_fd,
                    incoming,
                    encryptedIncoming))
                break;

            cout << "Server: " << incoming << endl;

            if (incoming != "Enter password:")
                continue;

            // Ask for password
            string password;

            cout << "Password: ";
            getline(cin, password);

            if (!sendEncrypted(socket_fd, password))
                break;

            // Receive login result
            if (!receiveEncrypted(
                    socket_fd,
                    incoming,
                    encryptedIncoming))
                break;

            cout << "Server: " << incoming << endl;

            if (incoming == "Login successful")
                loggedIn = true;

            continue;
        }

        if (!receiveEncrypted(
                socket_fd,
                incoming,
                encryptedIncoming))
            break;

        if (message == "LOGOUT")
        {
            cout << "Server: " << incoming << endl;

            if (incoming == "Logged out successfully")
                loggedIn = false;

            continue;
        }

        if (!loggedIn)
        {
            cout << "Server: " << incoming << endl;
            continue;
        }

        cout << "Client encrypted: "
             << caesarEncrypt(message) << endl;

        cout << "Client decrypted: "
             << message << endl;

        cout << "Server encrypted: "
             << encryptedIncoming << endl;

        cout << "Server decrypted: "
             << incoming << endl;

        if (incoming == "exit" || incoming == "bye")
            break;
    }

    // Closing socket
    close(socket_fd);

    return 0;

}
