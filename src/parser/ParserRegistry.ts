import type { JobParser } from "./JobParser";
import { WantedParser } from "./WantedParser";

const parsers: JobParser[] = [new WantedParser()];

export const findParser = (url: URL): JobParser | undefined =>
  parsers.find((parser) => parser.canParse(url));
