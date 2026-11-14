import crypto from "crypto";

const requireBffSecret = (req, res, next) => {
  const receivedSecret = req.headers["x-bff-secret"];
  const expectedSecret = process.env.BFF_SHARED_SECRET;

  console.log("BFF Secret Diagnostic:", {
    receivedPresent: Boolean(receivedSecret),
    expectedPresent: Boolean(expectedSecret),
    receivedLength: receivedSecret?.length || 0,
    expectedLength: expectedSecret?.length || 0,
  });

  if (!receivedSecret || !expectedSecret) {
    return res.status(401).json({
      message: "Unauthorized request.",
    });
  }

  const received = Buffer.from(receivedSecret);
  const expected = Buffer.from(expectedSecret);

  if (
    received.length !== expected.length ||
    !crypto.timingSafeEqual(received, expected)
  ) {
    return res.status(401).json({
      message: "Unauthorized request.",
    });
  }

  return next();
};

export default requireBffSecret;
