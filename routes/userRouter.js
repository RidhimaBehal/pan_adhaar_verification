var express = require('express');
var router = express.Router();
const jwt = require('jsonwebtoken');
JWT_SECRET="^&$BHJ&#HBD*(#(@)HE#&*#DY&*#)"
var userAPI = require('../controllers/userAPI');

const authenticateUser = async (req, res, next) => {
    try {
        const token = req.cookies?.user; // safely access the cookie
        // console.log(token)
        if (!token) {
            return res.redirect('/users/userlogin');
        }

        // Verify JWT
        req.user = jwt.verify(token, JWT_SECRET);
        next();
    } catch (error) {
        console.error("JWT Verification Error:", error.message);
        return res.redirect('/users/userlogin');
    }
};

router.get('/userlogin', userAPI.userlogin)
router.post('/login', userAPI.verifyuser);

router.get('/logout', authenticateUser, userAPI.logout);

router.get('/userdashboard',authenticateUser, userAPI.userdashboard)

router.get('/extractPAN',authenticateUser, userAPI.extractPAN)
router.get('/extractADHAAR', userAPI.extractADHAAR)

// Index route - render a simple form if you want
router.get("/", (req, res) => {
    res.render("index"); // ensure views/index.ejs exists
});

router.get("/getgst/:pan",authenticateUser, userAPI.extractGST);

// Upload route - processes buffer directly (no saving)
router.post("/upload", userAPI.uploadPAN_ADHAAR);

// backend route
router.post("/verifypan",authenticateUser, userAPI.verifyPAN);
router.post("/savepan", userAPI.savepan);

// API route
router.post("/getgstbypan",authenticateUser, userAPI.getGSTDetailsByPAN);



// view pan details
router.get("/viewpan",authenticateUser, userAPI.viewpan);
router.get("/getpandata", userAPI.getpandata);
router.get("/getgstdata/:pannumber", userAPI.getgstdata);
router.get("/viewadhar",authenticateUser, userAPI.viewadhar);


// view adhar
router.get("/getadhardata",authenticateUser, userAPI.getadhardata);
router.post("/addadhar",authenticateUser, userAPI.addadhar);
router.post("/saveboth", userAPI.saveboth);



// view gst
router.get("/viewgst",authenticateUser, userAPI.viewgst);
router.get("/getgstdata", userAPI.getallgstdata);



module.exports = router;