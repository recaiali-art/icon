declare module 'imagetracerjs' {
  const ImageTracer: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    imagedataToTracedata(imgd: { width: number; height: number; data: Uint8ClampedArray }, options: Record<string, unknown>): any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    svgpathstring(tracedata: any, layer: number, path: number, options: Record<string, unknown>): string;
  };
  export default ImageTracer;
}
