/*
 * utils/passwordStrength.js
 * ------------------------------------------------------------
 * YOUR WORK: the BACKEND password strength checker.
 */


function checkPasswordStrength(password) {
  // checks if pass is a string
  if(typeof password !=="string"){
    return{
      score: 0,
      strength:"weak",
      feedback:["password must be a string"]
    };
  }
   // checks if pass is empty or only spaces
   if(password.trim().length===0){
    return{
      score: 0,
      strength:"weak",
      feedback:["password cannot be empty or contain only spaces"]
    };
  }

  // adds a score variable of 0 and a empty feed back array
  let score=0;
  let feedback=[];

  // first rule at least 8 characters
  if (password.length>=8){
    score++;
  } else{
    feedback.push("use atleast 8 charachters");

  }

  // second rule at least one lower case letter
  if (/[a-z]/.test(password)){
    score++;
  }else{
    feedback.push("add a lower case letter");
  }

  //third rule at least one upper case letter
  if (/[A-Z]/.test(password)){
    score++;
  }else{
    feedback.push("add a upper case letter");
  }

  //fourth rule at least one digit
  if (/[0-9]/.test(password)){
    score++;
  }else{
    feedback.push("add a number");
  }

  //fifth rule at least one special character
  if(/[^a-zA-Z0-9\s]/.test(password)){
    score++;
  }else{
    feedback.push("add a special character");
  }
  
  //decides the pass words strength
  let strength;
  if(score <=2){
    strength="weak";
  }else if (score<=4){
    strength="medium";
  }else{
    strength="strong";
  }

  // return result
  return{
    score:score,
    strength:strength,
    feedback:feedback
  };
}

module.exports = { checkPasswordStrength };
