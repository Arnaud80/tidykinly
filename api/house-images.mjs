import { createHouseImageHandler } from '../server/house-images.mjs';
export const config = { maxDuration: 120 };
export default createHouseImageHandler(process.env);
