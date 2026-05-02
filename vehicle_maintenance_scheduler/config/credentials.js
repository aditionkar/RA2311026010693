require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });

const credentials = {
  email: process.env.EMAIL,
  name: process.env.NAME,
  rollNo: process.env.ROLL_NO,
  accessCode: process.env.ACCESS_CODE,
  clientID: process.env.CLIENT_ID,
  clientSecret: process.env.CLIENT_SECRET,
  accessToken: process.env.ACCESS_TOKEN,
  tokenType: process.env.TOKEN_TYPE || "Bearer",
  expiresIn: parseInt(process.env.TOKEN_EXPIRES_IN, 10),
  apiEndpoint: process.env.API_ENDPOINT,
  apiVersion: process.env.API_VERSION || "v1",
};

function getAuthorizationHeader() {
  return `${credentials.tokenType} ${credentials.accessToken}`;
}

function getUserInfo() {
  return {
    email: credentials.email,
    name: credentials.name,
    rollNo: credentials.rollNo,
  };
}

function isTokenValid() {
  const now = Math.floor(Date.now() / 1000);
  return now < credentials.expiresIn;
}

module.exports = {
  credentials,
  getAuthorizationHeader,
  getUserInfo,
  isTokenValid,
};
