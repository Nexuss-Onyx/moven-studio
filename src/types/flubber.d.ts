declare module 'flubber' {
  export interface FlubberOptions {
    maxSegmentLength?: number;
    string?: boolean;
    single?: boolean;
  }
  export function interpolate(
    fromShape: string | Array<[number, number]>,
    toShape: string | Array<[number, number]>,
    options?: FlubberOptions
  ): (t: number) => string;
  export function toCircle(
    fromShape: string,
    x: number,
    y: number,
    radius: number,
    options?: FlubberOptions
  ): (t: number) => string;
  export function fromCircle(
    x: number,
    y: number,
    radius: number,
    toShape: string,
    options?: FlubberOptions
  ): (t: number) => string;
}
