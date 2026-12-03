const requiredClientOrigins = [
  "https://test-x6s7.vercel.app",
  "http://localhost:5173",
];

export const createCorsOptions = (clientUrl = process.env.CLIENT_URL) => {
  const configuredClientOrigins = (clientUrl || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  const allowedClientOrigins = new Set([
    ...requiredClientOrigins,
    ...configuredClientOrigins,
  ]);

  return {
    origin: (origin, callback) => {
      callback(null, !origin || allowedClientOrigins.has(origin));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  };
};
