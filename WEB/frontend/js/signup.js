

const signupForm = document.getElementById("signup-form");
const passwordInput = document.getElementById("password");
const confirmInput = document.getElementById("confirm-password");
const strengthMeter = document.getElementById("strength-meter");
const strengthFill = document.getElementById("strength-bar-fill");
const strengthText = document.getElementById("strength-text");
const strengthFeedback = document.getElementById("strength-feedback");
const formMessage = document.getElementById("form-message");
const usernameInput = document.getElementById("username");

function showMessage(text, type) {
  formMessage.textContent = text;
  formMessage.className = "form-message " + type;
}

// PART A: strenght checker
passwordInput.addEventListener("input", () => {
  const password = passwordInput.value;

  // check pass rules
  const rules=[
    {
      test:password.length>=8,
      message:"use at least 8 characters"
    },
    {
      test:/[a-z]/.test(password),
      message:"add a lower case letter"
    },
    {
      test:/[A-Z]/.test(password),
      message:"add a upper case letter"
    },
    {
      test:/[0-9]/.test(password),
      message:"add a number"
    },
    {
      test:/[^a-zA-Z0-9\s]/.test(password),
      message:"add a special character"
    }
  ];

  // checks how many rules the password passes
  const score = rules.filter(rule=>rule.test).length

  //decides pass strenght
  let strenght="weak";

  if (score >= 3 && score<=4){
    strenght="medium";
  }
  else if (score ===5){
    strenght="strong";
  }
  
  // calculate progress bar percentage
  const percentage=(score/rules.length)*100;

  strengthFill.style.width=percentage+"%"

  //update strength meter class
  strengthMeter.className="strength-meter "+ strenght

  //update strenght text
  strengthText.textContent=
  "strength: " + strenght.charAt(0).toUpperCase()+strenght.slice(1);

  // removes previous feedback messages
  strengthFeedback.innerHTML=""

  //display rules that pass has not passed
  rules.forEach(rule=>{
    if (!rule.test){
      const li = document.createElement("li");
      li.textContent=rule.message;
      strengthFeedback.appendChild(li);
    }
  });

});

// Part B: signup form submission
signupForm.addEventListener("submit", async (event) => {

  // stops the form refressing the page
  event.preventDefault();

  // gets values etentered by user
  const username=usernameInput.value.trim();
  const password=passwordInput.value;
  const confirmpassword=confirmInput.value;

  // check wether passwords match
  if(password!==confirmpassword){
    return showMessage("passwords do not match","error");

  }
 
  try{
    
    //send signup info to backend
    const response=await fetch("/api/auth/signup",{
      method:"POST",
      headers:{
        "Content-type":"application/json"
      },

      body: JSON.stringify({
        username:username,
        password:password
      })
    });

    //read the backend reponse
    const data =await response.json();

    //check wether signup request failed
    if (!response.ok){
      return showMessage(data.error||"signup failed","error");
    }

    //show success message
    showMessage("account created successfully","success");

    //redirect user to login page
    setTimeout(()=>{
      window.location.href="index.html";
    },1000);
    
  
  }

  catch (error){

    //handel connection errors
    showMessage("unable to connect to the server","error");
  }
});
