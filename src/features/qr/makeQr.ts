import QRCode from "qrcode";

export const makeQr = (text: string) =>
  QRCode.toDataURL(text, {
    width: 600,
    margin: 2,
    color: { dark: "#000000", light: "#FFFFFF" },
  });
