import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  databaseUrl:
    process.env.DATABASE_URL ||
    'postgres://kopikita:kopikita_secret_password@localhost:5432/kopikita_db',
  jwtSecret: process.env.JWT_SECRET || 'kopikita_dev_jwt_secret_change_in_prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  midtransIsProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',
  midtransServerKey: process.env.MIDTRANS_SERVER_KEY || '',
  midtransClientKey: process.env.MIDTRANS_CLIENT_KEY || '',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  chatbotApiUrl: (
    process.env.CHATBOT_API_URL || 'https://jahis-coffee-chatbot.vercel.app'
  ).replace(/\/+$/, ''),
  forecastApiUrl: (
    process.env.FORECAST_API_URL ||
    'https://jahis-coffee-forecasting.vercel.app'
  ).replace(/\/+$/, ''),
};
