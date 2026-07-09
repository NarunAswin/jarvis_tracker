/**
 * Environment configuration and validation for Google Sheets integration.
 * This module validates that all required environment variables are set
 * and formats the Google private key for authentication.
 */

const rawEnv = {
  /**
   * Google Cloud Project ID
   */
  GOOGLE_PROJECT_ID: process.env.GOOGLE_PROJECT_ID!,

  /**
   * Google Service Account Email address
   */
  GOOGLE_CLIENT_EMAIL: process.env.GOOGLE_CLIENT_EMAIL!,

  /**
   * Google Service Account Private Key with unescaped newline characters
   */
  GOOGLE_PRIVATE_KEY: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n")!,

  /**
   * Google Sheets Spreadsheet ID from the spreadsheet URL
   */
  GOOGLE_SHEET_ID: process.env.GOOGLE_SHEET_ID!,
};

// Validate that all required environment variables are present
export function validateEnv() {
  const missingVars: string[] = [];

  for (const [key, value] of Object.entries(rawEnv)) {
    if (!value) {
      missingVars.push(key);
    }
  }

  if (missingVars.length > 0) {
    throw new Error(
      `Missing environment variable(s): ${missingVars.join(", ")}`
    );
  }
}

// Export a proxy that validates the environment on any property access
export const env = new Proxy(rawEnv, {
  get(target, prop) {
    validateEnv();
    return target[prop as keyof typeof rawEnv];
  },
});
