import next from "eslint-config-next";

const config = [
  { ignores: [".next/**", "out/**", "node_modules/**", "scripts/**", "next-env.d.ts"] },
  ...next,
  {
    // three.js objects are imperative by design: R3F mutates them every frame in useFrame.
    files: ["src/components/scene/**/*.tsx"],
    rules: { "react-hooks/immutability": "off" },
  },
];

export default config;
