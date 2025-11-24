const {extractCardDetailsFromBuffer} = require("../ocr");
const {extractCardDetailsFromBuffer2} = require("../ocr2");
var jwt = require('jsonwebtoken');
JWT_SECRET="^&$BHJ&#HBD*(#(@)HE#&*#DY&*#)"
const bcrypt = require('bcrypt');
const userService = require("../services/userService");
var userAPI = {}


userAPI.userlogin = (req, res) => {
    res.render("user/userlogin");
}

userAPI.verifyuser = async (req, res) => {
    try {
        const { email, password } = req.body;
        const [rows] = await userService.verifyAdminService(email);

        if (rows.length === 0) {
            return res.send({ responseCode: 3, message: "Invalid Email Address", data: [] });
        } else {
            // First, login password check
            const db_password = rows[0].password;
            const isMatch = await bcrypt.compare(password, db_password);

            if (!isMatch) {
                return res.send({ responseCode: 3, message: "Incorrect Password", data: [] });
            }

            // If password is correct, get sandbox access token
            const api_key = "key_live_013524d38a1347d9b8496e2c75fdecd6";
            const secret = "secret_live_e2d3a2389a8c4fa981d4ebd004718558";

            const response = await fetch("https://api.sandbox.co.in/authenticate", {
                method: "POST",
                headers: {
                    "accept": "application/json",
                    "x-api-key": api_key,
                    "x-api-secret": secret
                },
            });

            const data = await response.json();

            if (!response.ok) {
                console.error("Sandbox API Error:", data);
                return res.status(500).json({ error: "Access Token fetching failed", details: data });
            }

            const access_token = data.data.access_token || data.data; // depending on response structure
            // console.log("Access Token:", access_token);

            // Create JWT payload including sandbox access token
            const payload = {
                email: email,
                id: rows[0].id,
                sandbox_token: access_token  // <-- save access token in payload
            };

            const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '23h' });

            // Set cookie
            const expires = new Date();
            expires.setHours(expires.getHours() + 23);
            res.cookie('user', token, { expires: expires });

            const [records] = await userService.findAdmin(email, db_password);

            return res.send({
                responseCode: 2,
                message: "Login Successfully",
                data: records,
                access_token: access_token
            });
        }

    } catch (e) {
        console.log("Error --- ", e.message);
        return res.send({ responseCode: 1, message: e.message, data: [] });
    }
};


userAPI.logout = async (req, res) => {
    try {

        res.clearCookie("user");
        console.log("User logged out successfully");
        // Redirect to the login page
        return res.redirect("/users/userlogin");

    } catch (error) {
        console.error("Logout Error:", error.message);
        return res.status(500).json({ responseCode: 0, message: error.message });
    }
};



userAPI.userdashboard = (req, res) => {
    res.render("user/userdashboard");
}

userAPI.extractPAN = (req, res) => {
    res.render("user/extractPAN");
}

userAPI.extractADHAAR = (req, res) => {
    res.render("user/extractADHAAR");
}

userAPI.extractGST = (req, res) => {
    var {pan} = req.params;
    res.render("user/getGSTDetails", {pan});
}

userAPI.uploadPAN_ADHAAR = async(req, res) => {
    try {
        if (!req.files || !req.files.photo) {
            return res.json({error: "No file uploaded"});
        }
        const photo = req.files.photo;
        const buffer = photo.data; // Buffer of uploaded file
        // console.log(buffer)
        const type = req.body.type; // "PAN" or "AADHAR"
        if (!type) return res.json({error: "Missing 'type' field"});
        const result = await extractCardDetailsFromBuffer2(buffer, type);
        // console.log(result)
        return res.json(result);
    } catch (e) {
        console.error("Upload error:", e);
        return res.json({error: e.message || "Server error"});
    }
}

function formattedDateSQL(dt){
    const ar = dt.split("/");
    return `${ar[2]}-${ar[1]}-${ar[0]}`;
}

userAPI.verifyPAN = async(req, res) => {
    try {
        const {pan, name_as_per_pan, date_of_birth, fatherName} = req.body;
        const api_key = "key_live_013524d38a1347d9b8496e2c75fdecd6";
        const secret = "secret_live_e2d3a2389a8c4fa981d4ebd004718558";
        const access_token = req.user.sandbox_token;
        // console.log(access_token)
        const response = await fetch("https://api.sandbox.co.in/kyc/pan/verify", {
            method: "POST",
            headers: {
                "accept": "application/json",
                "content-type": "application/json",
                "x-api-key": api_key,
                "x-api-secret": secret,
                "x-api-version": "1.0",
                "Authorization": access_token
            },
            body: JSON.stringify({
                "@entity": "in.co.sandbox.kyc.pan_verification.request",
                pan: pan,
                name_as_per_pan:name_as_per_pan,
                date_of_birth:date_of_birth,
                consent:"y",
                reason:"kyc"
            })
        });
        const data = await response.json();
        console.log("response.json()", data.data)
        if (!response.ok) {
            console.error("Sandbox API Error:", data);
            return res.status(500).json({error: "PAN verification failed", details: data});
        }
        res.json(data);
    } catch (error) {
        console.error("PAN Verify Error:", error);
        res.status(500).json({error: "PAN verification failed", details: error.message});
    }
}


userAPI.getGSTDetailsByPAN = async(req, res) => {
    try {
        const { pan ,state_code } = req.body;
        const api_key = "key_live_013524d38a1347d9b8496e2c75fdecd6";
        const secret = "secret_live_e2d3a2389a8c4fa981d4ebd004718558";
        const access_token = req.user.sandbox_token;
        // console.log(access_token)
        if (!pan) {
            return res.status(400).json({ error: "PAN number is required" });
        }
        const response = await fetch(`https://api.sandbox.co.in/gst/compliance/public/pan/search?state_code=${state_code}`, {
            method: "POST",
            headers: {
                "accept": "application/json",
                "content-type": "application/json",
                "x-api-key": api_key,
                "Authorization": access_token
            },
            body: JSON.stringify({pan})
        });
        const data = await response.json();
        // console.log(data.data);

        if (data && data.data && Array.isArray(data.data) && data.data.length > 0) {
            // Map all GST records
            const gst_records = data.data.map(item => ({
                gstin: item.gstin,
                lgnm: item.data.lgnm,
                stjCd: item.data.stjCd,
                stj: item.data.stj,
                tradeNam: item.data.tradeNam,
                sts: item.data.sts,
                einvoiceStatus: item.data.einvoiceStatus
            }));

            for (let row of gst_records) {
                // ✅ Check if record already exists before inserting
                const existing = await userService.checkExistingGST(pan, row.gstin);

                if (!existing) {
                    // Only insert if not already present
                    await userService.addGSTDetails(
                        pan,
                        state_code,
                        row.gstin,
                        row.lgnm,
                        row.tradeNam,
                        row.stjCd,
                        row.stj,
                        row.sts,
                        row.einvoiceStatus
                    );
                } else {
                    console.log(`⚠️ Skipped duplicate entry for PAN: ${pan}, GSTIN: ${row.gstin}`);
                }
            }

            return res.json({ pan, gst_records });
        } else {
            return res.json({ pan, gst_records: [], message: "No GST numbers found" });
        }

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Server Error", details: error.message });
    }
}

userAPI.viewpan = (req, res) => {
    res.render("user/viewpan");
}

userAPI.getpandata = async(req, res) => {
    try {
        try
        {
            var [records] = await userService.viewpanServices();
            return res.json({error: false,message: 'Data Fetched ', records: records,responseCode:2,data:records});
        }
        catch (e)
        {
            return res.json({error: true, message: e.message,responseCode:1,data:[]});
        }

    } catch (error) {
        console.error("PAN Error:", error);
        res.status(500).json({error: "PAN data fetching failed", details: error.message});
    }
}

userAPI.getgstdata = async(req, res) => {
    try {
        // console.log("hello");
        const {pannumber}=req.params;

        const [records] = await userService.getgstServices(pannumber);

        return res.json({
            error: false,
            message: 'Data Fetched',
            records: records,
            responseCode: 2,
            data: records
        });

    } catch (error) {
        console.error("PAN Error:", error);
        res.status(500).json({
            error: "PAN data fetching failed",
            details: error.message
        });
    }

}

userAPI.viewadhar = (req, res) => {
    res.render("user/viewadhar");
}

userAPI.getadhardata = async(req, res) => {
    try {
        try
        {
            var [records] = await userService.viewadharServices();
            return res.json({error: false,message: 'Data Fetched ', records: records,responseCode:2,data:records});
        }
        catch (e)
        {
            return res.json({error: true, message: e.message,responseCode:1,data:[]});
        }

    } catch (error) {
        console.error("PAN Error:", error);
        res.status(500).json({error: "PAN data fetching failed", details: error.message});
    }
}

userAPI.addadhar = async (req, res) => {
    try {

        const { adhaarnumber, name, dateofbirth, gender, address } = req.body;
        console.log(adhaarnumber,name)

        const adhaarfront = req.files?.adhaarfront;
        const adhaarback = req.files?.adhaarback;

        if (!adhaarfront || !adhaarback) {
            return res.json({ error: true, message: "Both Aadhaar front and back images are required" });
        }

        const server_path1 = `public/uploads/${Date.now()}_${adhaarfront.name}`;
        const server_path2 = `public/uploads/${Date.now()}_${adhaarback.name}`;
        const db_path1 = `/uploads/${Date.now()}_${adhaarfront.name}`;
        const db_path2 = `/uploads/${Date.now()}_${adhaarback.name}`;

        // ✅ Wrap mv() calls in Promises and run both together
        await Promise.all([
            new Promise((resolve, reject) => {
                adhaarfront.mv(server_path1, err => (err ? reject(err) : resolve()));
            }),
            new Promise((resolve, reject) => {
                adhaarback.mv(server_path2, err => (err ? reject(err) : resolve()));
            })
        ]);

        // ✅ If both files saved successfully, now proceed
        await userService.createNewaadhar({
            name,
            adhaarnumber,
            dateofbirth,
            gender,
            address,
            adhaarfront: db_path1,
            adhaarback: db_path2
        });

        res.json({ error: false, message: "Aadhaar details saved successfully" });

    } catch (e) {
        console.log(e)
        return res.json({
            error: true,
            message: e.message,
            responseCode: 1,
            data: []
        });
    }
};



userAPI.savepan = async (req, res) => {
    try {
        const { pannumber, name, fathername, dateofbirth, status, category, linkedToAadhaar } = req.body;
        const { photo } = req.files || {};
        //  Extract file extension safely
        const ext = photo.name.split('.').pop();

        //  Generate unique filename using timestamp + random string
        const uniqueName = `pan_${Date.now()}_${Math.floor(Math.random() * 10000)}.${ext}`;


        const [rows] = await userService.fetchPan(pannumber);
        if (rows.length > 0) {
            return res.json({ error: true, message: "Data already exists" });
        }

        if (photo) {
            server_path = `public/uploads/${uniqueName}`;
            db_path = `/uploads/${uniqueName}`;

            photo.mv(server_path, async (error) => {
                if (error) {
                    return res.json({ error: true, message: error.message });
                }

                // ✅ Corrected here — pass panphoto instead of db_path
                await userService.createNewPan({
                    name,
                    pannumber,
                    fathername,
                    dateofbirth,
                    status,
                    category,
                    linkedToAadhaar,
                    panphoto: db_path, // ✅ fixed
                });

                res.json({ error: false, message: "PAN details saved successfully" });
            });
        } else {
            // ✅ Handle case if no photo uploaded
            await userService.createNewPan({
                name,
                pannumber,
                fathername,
                dateofbirth,
                status,
                category,
                linkedToAadhaar,
                panphoto: "",
            });
            res.json({ error: false, message: "PAN details saved successfully (without photo)" });
        }
    } catch (e) {
        console.log(e);
        res.json({ error: true, message: e.message });
    }
};


userAPI.saveboth = async (req, res) => {
    try {
        const {  name,pannumber,fathername, dateofbirth, status, category, linkedToAadhaar,adhaarnumber,gender, address } = req.body;


        const photo = req.files?.photo;
        const adhaarfront = req.files?.adhaarfront;
        const adhaarback = req.files?.adhaarback;

        //  Extract file extension safely
        const ext = photo.name.split('.').pop();

        //  Generate unique filename using timestamp + random string
        const uniqueName = `pan_${Date.now()}_${Math.floor(Math.random() * 10000)}.${ext}`;



        if (!adhaarfront || !adhaarback || !photo) {
            return res.json({ error: true, message: "PAN , Aadhaar front and back images are required" });
        }

        const [rows] = await userService.fetchpanandadhaar(pannumber,adhaarnumber);
        if (rows.length > 0) {
            return res.json({ error: true, message: "Data already exists" });
        }


       const  server_path = `public/uploads/${uniqueName}`;
       const  db_path = `/uploads/${uniqueName}`;


        const server_path1 = `public/uploads/${Date.now()}_${adhaarfront.name}`;
        const server_path2 = `public/uploads/${Date.now()}_${adhaarback.name}`;
        const db_path1 = `/uploads/${Date.now()}_${adhaarfront.name}`;
        const db_path2 = `/uploads/${Date.now()}_${adhaarback.name}`;




        await Promise.all([
            new Promise((resolve, reject) => {
                photo.mv(server_path, err => (err ? reject(err) : resolve()));
            }),
            new Promise((resolve, reject) => {
                adhaarfront.mv(server_path1, err => (err ? reject(err) : resolve()));
            }),
            new Promise((resolve, reject) => {
                adhaarback.mv(server_path2, err => (err ? reject(err) : resolve()));
            })
        ]);


        await userService.createNewPanandadhar({  name,pannumber,fathername, dateofbirth, status, category, linkedToAadhaar,adhaarnumber,gender, address,
        panphoto:db_path,
            adhaarfront:db_path1,
            adhaarback:db_path2,

        });
        res.json({ error: false, message: "PAN details saved successfully" });
    } catch (e) {
        res.json({ error: true, message: e.message });
    }
};


userAPI.viewgst = (req, res) => {
    res.render("user/viewgst");
}

userAPI.getallgstdata = async(req, res) => {
    try {
        try
        {
            var [records] = await userService.viewgstServices();
            return res.json({error: false,message: 'Data Fetched ', records: records,responseCode:2,data:records});
        }
        catch (e)
        {
            return res.json({error: true, message: e.message,responseCode:1,data:[]});
        }

    } catch (error) {
        console.error("PAN Error:", error);
        res.status(500).json({error: "PAN data fetching failed", details: error.message});
    }
}



module.exports = userAPI;