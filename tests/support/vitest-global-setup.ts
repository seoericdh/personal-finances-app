import { FIXED_TIME_ZONE } from "./fixed-time";

export default function setup() {
  process.env.TZ = FIXED_TIME_ZONE;
}
