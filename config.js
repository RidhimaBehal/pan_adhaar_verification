const OCR_API_KEY = process.env.OCR_API_KEY;

const config = {
    PAN: {
        number: /[A-Z]{5}[0-9]{4}[A-Z]/,
        name: /Name\s*[:\-]?\s*([A-Z\s]+)/i,
        fatherName: /Father'?s Name\s*[:\-]?\s*([A-Z\s]+)/i,
        dob: /Date of Birth\s*[:\-]?\s*(\d{2}\/\d{2}\/\d{4})/i
    },
    AADHAR: {
        number: /\d{4}\s\d{4}\s\d{4}/,
        name: /Name\s*[:\-]?\s*([A-Z\s]+)/i,
        dob: /DOB\s*[:\-]?\s*(\d{2}\/\d{2}\/\d{4})/i,
        gender: /Gender\s*[:\-]?\s*(Male|Female|Other)/i,
        address: /Address\s*[:\-]?\s*([\w\s,.-]+)/i
    }
};

module.exports = {config, OCR_API_KEY};
