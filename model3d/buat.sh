#!/bin/bash
# Bangun ulang model: Blender -> GLB -> Meshopt -> app/src/aset. Pakai: bash buat.sh [jenis...]
cd "$(dirname "$0")"; BL="${BLENDER:-$HOME/Documents/Blender/blender-5.3.1-windows-x64/blender.exe}"; mkdir -p hasil ../app/src/aset
semua="${*:-bodi lensa lampu tripod}"
jalan() { "$BL" -b --factory-startup -P $1.py -- $2 > hasil/log-$1-$2.txt 2>&1; }
for v in siluet ringan detail; do for j in $semua; do jalan $j $v & done; [ $v = siluet ] && jalan rak x & wait; done
for j in $semua; do for v in ringan detail; do ../app/node_modules/.bin/gltfpack -i hasil/${j}_$v.glb -o ../app/src/aset/${j}_$v.glb -cc -vpf -vtf; done; done
python rakit.py
grep -hE "SEGITIGA|SILUET|^Error|Error:" hasil/log-*.txt; ls -l ../app/src/aset
