const Tesseract = require("tesseract.js");
const sharp = require("sharp");
const {config} = require("./config");

// Expose a function that accepts an image Buffer (no file path)
async function extractCardDetailsFromBuffer(imageBuffer, cardType) {
    // Validate card type
    if (!(cardType in config)) {
        throw new Error("Invalid card type");
    }
    try {
        // Preprocess image in-memory with sharp for better OCR
        // Adjust resize/greyscale/threshold as needed for your input images
        const processedBuffer = await sharp(imageBuffer)
            .resize({width: 1200, withoutEnlargement: true}) // keep aspect, big enough for OCR
            .greyscale()
            .normalise()
            .threshold(150) // binarize
            .toFormat("png")
            .toBuffer();

        // Run OCR on processed buffer
        const {data: {text}} = await Tesseract.recognize(processedBuffer, "eng", {
            // logger: m => console.log(m) // uncomment to see tesseract progress in logs
        });

        // Extract details using regex
        return extractDetails(text, cardType);
    } catch (error) {
        // Re-throw so caller can handle/log
        throw error;
    }
}

// simple extraction helper
function extractDetails(ocrText, cardType) {
    const regex = config[cardType];
    const matches = ocrText.match(regex);

    return {
        Number: matches ? matches[0].trim() : `${cardType} Number not found`,
        rawTextSample: ocrText.slice(0, 500) // optional: include a short sample for debugging
    };
}

module.exports = {extractCardDetailsFromBuffer};

//
// const Tesseract = require("tesseract.js");
// const sharp = require("sharp");
// const {config} = require("./config");
// // Expose a function that accepts an image Buffer (no file path)
// async function extractCardDetailsFromBuffer(imageBuffer, cardType) {
//     if (!(cardType in config)) {
//         throw new Error("Invalid card type");
//     }
//     try {
//         // Preprocess image in-memory with sharp for better OCR
//         const processedBuffer = await sharp(imageBuffer)
//             .resize({ width: 1200, withoutEnlargement: true }) // upscale moderately
//             .greyscale()
//             .normalise()
//             .threshold(170) // aggressive binarization to emphasize English text
//             .toFormat("png")
//             .toBuffer();
//
//         // Run OCR (English only)
//         const { data: { text } } = await Tesseract.recognize(processedBuffer, "eng", {
//             // logger: m => console.log(m) // uncomment to debug progress
//         });
//
//         // Extract Aadhaar details
//         return extractAadhaarDetails(text);
//
//     } catch (error) {
//         throw error;
//     }
// }
// function extractAadhaarDetails(ocrText) {
//     let result = {
//         Number: "Not found",
//         Name: "Not found",
//         DOB: "Not found",
//         Gender: "Not found",
//         rawTextSample: ocrText.slice(0, 500) // short preview for debugging
//     };
//
//     // Aadhaar Number (XXXX XXXX XXXX OR continuous digits)
//     const numMatch = ocrText.match(/(\d{4}[\s-]?\d{4}[\s-]?\d{4})/);
//     if (numMatch) result.Number = numMatch[1].replace(/[\s-]/g, "");
//
//     // DOB (DD/MM/YYYY)
//     const dobMatch = ocrText.match(/\b\d{2}\/\d{2}\/\d{4}\b/);
//     if (dobMatch) result.DOB = dobMatch[0].trim();
//
//     // Gender
//     const genderMatch = ocrText.match(/\b(MALE|FEMALE)\b/i);
//     if (genderMatch) result.Gender = genderMatch[0].toUpperCase();
//
//     // Name: line before DOB usually contains name
//     const nameMatch = ocrText.match(/([A-Z][a-z]+(?:\s[A-Z][a-z]+)+)\s+.*DOB/);
//     if (nameMatch) {
//         result.Name = nameMatch[1].trim();
//     } else {
//         // fallback: look for first capitalized word sequence
//         const fallbackName = ocrText.match(/([A-Z][a-z]+(?:\s[A-Z][a-z]+)+)/);
//         if (fallbackName) result.Name = fallbackName[1].trim();
//     }
//
//     return result;
// }
//
// module.exports = { extractCardDetailsFromBuffer };
