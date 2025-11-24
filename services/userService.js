const {pool} = require('../connection')

const userService = {}


userService.verifyAdminService = (email) => {
    return pool.query(`select * from user where email="${email}"`)
}
userService.findAdmin = (email, password) => {
    return pool.query(`SELECT * FROM user WHERE email = ? AND password = ?`, [email, password]);
};






userService.addPANDetails = (pannumber, name, dateofbirth, fathername) => {
    return pool.query(`insert into pandetails (pannumber, name, fathername, dateofbirth) values (?,?,?,?)`,[pannumber, name, fathername, dateofbirth])
}

userService.addGSTDetails = (pan,state_code,gstin,lgnm,tradename,stjCd,stj,sts,einvoiceStatus) => {
    return pool.query(`insert into gstdetails (pannumber, state_code, gstin, legalname, tradename, divisioncode, divisionname, status, einvoicestatus) values (?,?,?,?,?,?,?,?,?)`,[pan,state_code,gstin,lgnm,tradename,stjCd,stj,sts,einvoiceStatus])
}

userService.viewpanServices = () => {
    return pool.query(`SELECT * FROM pan_adhar `)
}
userService.getgstServices=(pannumber)=>
{
    return pool.query(`select * from gstdetails where pannumber='${pannumber}'`);
}
userService.viewadharServices = () => {
    return pool.query(`SELECT * FROM pan_adhar`)
}

userService.fetchadharServices=(adhaarnumber)=>
{
    return pool.query(`select * from pan_adhar where adhaarnumber='${adhaarnumber}'`);
}

userService.createNewaadhar = async ({ adhaarnumber, name, dateofbirth, gender, address, adhaarfront, adhaarback }) => {
    const query = `
        INSERT INTO pan_adhar 
        (name, fathername, pannumber, dateofbirth, status, category, linkedToAadhaar, adhaarnumber, gender, address, panphoto, adhaarfront, adhaarback)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const values = [name, '', '', dateofbirth, '', '', '', adhaarnumber, gender, address, '', adhaarfront, adhaarback];

    return await pool.query(query, values);
};

userService.fetchPan=(pannumber) =>{

    return pool.query(`select * from pan_adhar where pannumber='${pannumber}'`);

}
userService.createNewPan = ({ name, pannumber, fathername, dateofbirth, status, category, linkedToAadhaar, panphoto }) => {
    return pool.query(
        `INSERT INTO pan_adhar (name, pannumber, fathername, dateofbirth, status, category, linkedToAadhaar, adhaarnumber, gender, address, panphoto)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [name, pannumber, fathername, dateofbirth, status, category, linkedToAadhaar, '', '', '', panphoto]
    );
};

userService.fetchpanandadhaar = (pannumber, adhaarnumber) => {
    return pool.query(
        `SELECT * FROM pan_adhar WHERE pannumber = ? AND adhaarnumber = ?`,
        [pannumber, adhaarnumber]
    );
};

userService.createNewPanandadhar=({ name,pannumber,fathername, dateofbirth, status, category, linkedToAadhaar,adhaarnumber,gender, address , panphoto , adhaarfront , adhaarback }) =>{


    return pool.query(
        `insert into pan_adhar ( name,pannumber,fathername, dateofbirth, status, category, linkedToAadhaar,adhaarnumber,gender, address, panphoto , adhaarfront , adhaarback)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ? ,? ,?,?)`,
        [ name,pannumber,fathername, dateofbirth, status, category, linkedToAadhaar,adhaarnumber,gender, address, panphoto , adhaarfront , adhaarback]
    );

}

userService.viewgstServices = () => {
    return pool.query(`SELECT * FROM gstdetails`)
}

userService.checkExistingGST = async (pan, gstin) => {
    const query = `SELECT COUNT(*) AS count FROM gstdetails WHERE pannumber = ? AND gstin = ?`;
    const [rows] = await pool.query(query, [pan, gstin]);
    return rows[0].count > 0; // ✅ true if exists
};



module.exports = userService;