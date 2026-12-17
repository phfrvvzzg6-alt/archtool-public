#!/bin/sh
# src/ のファイルをつなげて、1ファイルで動く index.html を作る
cd "$(dirname "$0")"
{ cat src/head.html
  echo '<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>'
  echo '<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js"></script>'
  echo '<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/exporters/STLExporter.js"></script>'
  echo '<script>'
  for f in core.js sample.js elev.js site.js struct.js equip.js design.js draw.js; do sed '/^if(typeof module/d' src/$f; done
  echo '</script><script>'; cat src/app.js; echo '</script>'; echo '</body></html>'; } > index.html
wc -c index.html
