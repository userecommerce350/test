const defaultClientOrigins = "https://test-x6s7.vercel.app,http://localhost:5173";

export const createCorsOptions = (clientUrl = process.env.CLIENT_URL) => {
  const allowedClientOrigins = (clientUrl || defaultClientOrigins)
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    origin: (origin, callback) => {
      callback(null, !origin || allowedClientOrigins.includes(origin));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  };
};
