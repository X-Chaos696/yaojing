#!/bin/bash
# 爻镜 APK 打包脚本
set -e
cd "$(dirname "$0")"
BT=/root/workspace/.tools/android-15
AJ=/root/workspace/.tools/android-35/android.jar
Q="qemu-x86_64-static -L /root/workspace/.tools/x86root"
KS=signing/yaojing.keystore
OUT=build
NAME=yaojing.apk

rm -rf $OUT
mkdir -p $OUT/classes $OUT/gen signing

echo "== [1/6] 生成数据 =="
python3 content/build_data.py
python3 tools/make_data_js.py
rm -f assets/data/*.json

echo "== [2/6] 编译资源 =="
$Q $BT/aapt2 compile --dir res -o $OUT/res.zip
$Q $BT/aapt2 link -o $OUT/base.apk -I $AJ --manifest AndroidManifest.xml \
  -A assets --java $OUT/gen --min-sdk-version 26 --target-sdk-version 35 \
  --version-code 5 --version-name 1.2.2 $OUT/res.zip

echo "== [3/6] 编译 Java =="
javac -nowarn --release 11 -encoding UTF-8 -cp $AJ -d $OUT/classes \
  src/MainActivity.java $OUT/gen/com/yaojing/app/R.java

echo "== [4/6] 转 dex =="
java -cp $BT/lib/d8.jar com.android.tools.r8.D8 --min-api 26 --lib $AJ \
  --output $OUT $(find $OUT/classes -name '*.class')

echo "== [5/6] 打包对齐 =="
python3 tools/pack.py $OUT/base.apk $OUT/classes.dex $OUT/unsigned.apk

echo "== [6/6] 签名 =="
if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -alias yaojing -keyalg RSA -keysize 2048 \
    -validity 10000 -storepass yaojing2026 -keypass yaojing2026 \
    -dname "CN=YaoJing, OU=OpenSource, O=YaoJing, L=Shanghai, C=CN" 2>/dev/null
fi
java -jar $BT/lib/apksigner.jar sign --ks "$KS" --ks-pass pass:yaojing2026 \
  --key-pass pass:yaojing2026 --ks-key-alias yaojing --min-sdk-version 26 \
  --out "$OUT/$NAME" "$OUT/unsigned.apk"
java -jar $BT/lib/apksigner.jar verify --min-sdk-version 26 "$OUT/$NAME"
ls -la "$OUT/$NAME"
echo "APK OK: $(pwd)/$OUT/$NAME"
