/*
 * login.js
 * ------------------------------------------------------------
 * YOUR WORK: make the login form talk to the backend.
 *
 */


const loginForm = document.getElementById("login-form");
const formMessage = document.getElementById("form-message");

// Helper: show a message under the form. type is "error" or "success".
function showMessage(text, type) {
  formMessage.textContent = text;
  formMessage.className = "form-message " + type;
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  //get username and pass
  const usernameInput= document.getElementById("username");
  const passwordInput= document.getElementById("password");

  const username=usernameInput.value.trim();
  const password=passwordInput.value;

  //check if fields are empty
  if(username===""||password===""){
    return showMessage("please enter username and password","error");
  }

 try{

  //send login info to backend
  const response=await fetch("/api/auth/login",{
    method:"POST",
    headers:{
      "Content-type":"application/json"
    },
    body: JSON.stringify({
      username: username,
      password: password
    })
  });

  //read backend response
  const data = await response.json();

  //check if login failed
  if (!response.ok){
    return showMessage(data.error||"login failed","error");
  }
    
  //save usermname
  localStorage.setItem("username",data.username);

  //redirect to chat page
  window.location.href="chat.html";
 }

  catch (error){
    showMessage("unable to connect to the server","error");
  }
});
