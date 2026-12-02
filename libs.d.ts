// bun build --compile 以文本方式内嵌的资源（见 src/bin.ts）
declare module "*.yml" {
  const content: string;
  export default content;
}
declare module "*.html" {
  const content: string;
  export default content;
}
