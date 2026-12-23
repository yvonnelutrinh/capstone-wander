import crypto from "crypto";

// Identify a returning visitor by IP plus a hash of IP + user agent.
export const getVisitor = (req) => {
    const forwarded = req.headers["x-forwarded-for"];
    const ip = forwarded
        ? forwarded.split(",")[0].trim() // first IP when behind a proxy
        : req.socket?.remoteAddress || "unknown";
    const userAgent = req.headers["user-agent"] || "unknown";
    const hash = crypto.createHash("sha256").update(ip + userAgent).digest("hex");
    return { ip, hash };
};
