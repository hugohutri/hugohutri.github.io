/// <reference types="vite/client" />

declare const __COMMIT__: string;
declare const __BUILT__: string;

declare module "*.glsl" {
  const src: string;
  export default src;
}
