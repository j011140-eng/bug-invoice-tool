# three.min.js

Three.js 0.188.0，授權見 `three-LICENSE.txt`。只含遊戲用到的部分，清單在 `three-entry.js`。

重新打包（在裝了 `three@0.188.0` 和 `esbuild` 的資料夾）：

```
npx esbuild three-entry.js --bundle --minify --format=iife --global-name=THREE --outfile=three.min.js
```
