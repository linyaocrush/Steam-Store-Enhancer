// Retired one-time migration tool. Its historical line offsets cannot safely
// extract the current modular build and must never overwrite source files.
console.error('extract.mjs 已停用：请直接编辑 src/，然后运行 npm run build。参见 docs/architecture.md。');
process.exitCode = 1;
