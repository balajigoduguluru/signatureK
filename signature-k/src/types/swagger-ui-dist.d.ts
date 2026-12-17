declare module 'swagger-ui-dist' {
  export function getAbsoluteFSPath(): string;
  export function absolutePath(): string;
  const swaggerUiDist: {
    getAbsoluteFSPath: () => string;
    absolutePath: () => string;
  };
  export default swaggerUiDist;
}
