// const sharp = require('sharp');
// const axios = require('axios');
// const FormData = require('form-data');
// const { config } = require('./config'); // Config file for keys or settings
// const {  OCR_API_KEY } = require('./config');
//
//
//
// // const OCR_API_KEY = 'K81874709688957';
// // // Replace if needed
//
//
//
// async function extractCardDetailsFromBuffer2(imageBuffer, cardType) {
//     try {
//         // console.log("-------",OCR_API_KEY)
//         //  Normalize cardType
//         cardType = cardType?.toString().trim().toUpperCase();
//         console.log("Card Type:", cardType);
//
//         if (!['PAN', 'AADHAR'].includes(cardType)) {
//             throw new Error("Invalid card type — must be 'PAN' or 'AADHAR'");
//         }
//
//         // 2️⃣ Preprocess image with Sharp for better OCR accuracy
//         const processedBuffer = await sharp(imageBuffer)
//             .resize({ width: 1200, withoutEnlargement: true })
//             .greyscale()
//             .normalize()
//             .toFormat('jpeg')
//             .toBuffer();
//
//         // 3️⃣ Convert image to base64 for OCR.Space
//         const base64Image = `data:image/jpeg;base64,${processedBuffer.toString('base64')}`;
//
//         //  Prepare form data for OCR request
//         const form = new FormData();
//         form.append('base64Image', base64Image);
//         form.append('apikey', OCR_API_KEY);
//         form.append('OCREngine', '2');
//         form.append('detectOrientation', 'true');
//
//         //    Send to OCR.Space
//         const response = await axios.post('https://api.ocr.space/parse/image', form, {
//             headers: form.getHeaders(),
//         });
//
//         const data = response.data;
//
//         if (response.status === 403) {
//             throw new Error("OCR API key invalid or blocked (403)");
//         }
//
//         if (!data.ParsedResults || !data.ParsedResults[0]?.ParsedText?.trim()) {
//             throw new Error("No text detected by OCR");
//         }
//
//         const text = data.ParsedResults[0].ParsedText;
//         const lines = text.split('\n').map(line => line.trim()).filter(line => line);
//
//         // 6️⃣ Extract fields
//         const result = { rawTextSample: text.slice(0, 500) }; // Keep sample for debugging
//
//         if (cardType === 'PAN') {
//             result.number =
//                 lines.find(l => /[A-Z]{5}\s*[0-9]{4}\s*[A-Z]/i.test(l))?.replace(/\s+/g, '') ||
//                 'number not found';
//             result.name =
//                 lines.find((l, i) => i > 0 && /^[A-Z\s]+$/.test(l)) || 'name not found';
//             result.fatherName =
//                 lines.find((l, i) => i > 1 && /^[A-Z\s]+$/.test(l)) || 'father name not found';
//             result.dob =
//                 lines.find(l => /\d{2}\/\d{2}\/\d{4}/.test(l)) || 'dob not found';
//         } else if (cardType === 'AADHAR') {
//             result.number =
//                 lines.find(l => /\d{4}\s*\d{4}\s*\d{4}/.test(l))?.replace(/\s+/g, '') ||
//                 'number not found';
//             result.name =
//                 lines.find((l, i) => i < 5 && /[A-Za-z]/.test(l)) || 'name not found';
//             result.dob =
//                 lines.find(l => /\d{2}\/\d{2}\/\d{4}/.test(l)) || 'dob not found';
//             result.gender =
//                 lines.find(l => /(male|female|other)/i.test(l)) || 'gender not found';
//
//             // Address: everything after gender till end
//             const genderIndex = lines.findIndex(l => /(male|female|other)/i.test(l));
//             result.address =
//                 genderIndex >= 0
//                     ? lines.slice(genderIndex + 1).join(', ')
//                     : 'address not found';
//         }
//
//         console.log("✅ Extracted Data:", result);
//         return result;
//
//     } catch (err) {
//         console.error('⚠️ OCR Error:', err.message);
//         return { error: err.message };
//     }
// }
//
// module.exports = { extractCardDetailsFromBuffer2 };
//



const sharp = require('sharp');
const axios = require('axios');
const FormData = require('form-data');
const { config, OCR_API_KEY } = require('./config'); // Import regex + API key

async function extractCardDetailsFromBuffer2(imageBuffer, cardType) {
    try {
        cardType = cardType?.toString().trim().toUpperCase();
        console.log("Card Type:", cardType);

        if (!['PAN', 'AADHAR'].includes(cardType)) {
            throw new Error("Invalid card type — must be 'PAN' or 'AADHAR'");
        }

        // Preprocess image
        const processedBuffer = await sharp(imageBuffer)
            .resize({ width: 1200, withoutEnlargement: true })
            .greyscale()
            .normalize()
            .toFormat('jpeg')
            .toBuffer();

        const base64Image = `data:image/jpeg;base64,${processedBuffer.toString('base64')}`;

        const form = new FormData();
        form.append('base64Image', base64Image);
        form.append('apikey', OCR_API_KEY);
        form.append('OCREngine', '2');
        form.append('detectOrientation', 'true');

        const response = await axios.post('https://api.ocr.space/parse/image', form, {
            headers: form.getHeaders(),
        });

        // Check HTTP status codes
        if (response.status === 403) {
            throw new Error("OCR API key invalid or expired — please check your key.Get a new key here: https://ocr.space/ocrapi/freekey");
        }

        const data = response.data;

        // OCR-specific errors
        if (!data.ParsedResults || !data.ParsedResults[0]?.ParsedText?.trim()) {
            throw new Error("No text detected by OCR — maybe the image is unclear or the API key is invalid.Get a new key here: https://ocr.space/ocrapi/freekey");
        }

        const text = data.ParsedResults[0].ParsedText;
        const lines = text.split('\n').map(line => line.trim()).filter(line => line);

        // Extract fields
        const result = { rawTextSample: text.slice(0, 500) };

        if (cardType === 'PAN') {
            result.number =
                lines.find(l => /[A-Z]{5}\s*[0-9]{4}\s*[A-Z]/i.test(l))?.replace(/\s+/g, '') ||
                'number not found';
            result.name =
                lines.find((l, i) => i > 0 && /^[A-Z\s]+$/.test(l)) || 'name not found';
            result.fatherName =
                lines.find((l, i) => i > 1 && /^[A-Z\s]+$/.test(l)) || 'father name not found';
            result.dob =
                lines.find(l => /\d{2}\/\d{2}\/\d{4}/.test(l)) || 'dob not found';
        } else if (cardType === 'AADHAR') {
            result.number =
                lines.find(l => /\d{4}\s*\d{4}\s*\d{4}/.test(l))?.replace(/\s+/g, '') ||
                'number not found';
            result.name =
                lines.find((l, i) => i < 5 && /[A-Za-z]/.test(l)) || 'name not found';
            result.dob =
                lines.find(l => /\d{2}\/\d{2}\/\d{4}/.test(l)) || 'dob not found';
            result.gender =
                lines.find(l => /(male|female|other)/i.test(l)) || 'gender not found';

            const genderIndex = lines.findIndex(l => /(male|female|other)/i.test(l));
            result.address =
                genderIndex >= 0
                    ? lines.slice(genderIndex + 1).join(', ')
                    : 'address not found';
        }

        console.log(" Extracted Data:", result);
        return result;

    } catch (err) {
        // Custom alerts
        if (err.message.includes('403') || err.message.toLowerCase().includes('invalid or expired')) {
            console.error('⚠️ ALERT: Your OCR API key may have expired or is invalid. Get a new key here: https://ocr.space/ocrapi/freekey');
        } else if (err.message.includes('No text detected')) {
            console.error('⚠️ ALERT: OCR failed — image may be unclear or unreadable. Get a new API key here: https://ocr.space/ocrapi/freekey');
        } else {
            console.error('⚠️ OCR Error:', err.message);
        }


        return { error: err.message };
    }
}

module.exports = { extractCardDetailsFromBuffer2 };
