
const createImage = (url) => {
    return new Promise((resolve, reject) => {
        const image = new Image();

        image.onload = () => resolve(image);
        image.onerror = reject;

        image.src = url;
    });
};


export const getCroppedImg = async (
    imageSrc,
    pixelCrop,
    outputSize = 800
) => {

    const image = await createImage(imageSrc);

    const canvas = document.createElement("canvas");

    canvas.width = outputSize;
    canvas.height = outputSize;

    const ctx = canvas.getContext("2d");

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    ctx.drawImage(
        image,
        pixelCrop.x,
        pixelCrop.y,
        pixelCrop.width,
        pixelCrop.height,
        0,
        0,
        outputSize,
        outputSize
    );

    return new Promise((resolve, reject) => {

        canvas.toBlob(
            (blob) => {

                if (!blob) {
                    reject(new Error("Image processing failed."));
                    return;
                }

                resolve(blob);

            },
            "image/jpeg",
            0.9
        );

    });

};
