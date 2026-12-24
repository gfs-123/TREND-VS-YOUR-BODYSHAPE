#!/bin/bash
# mux.sh <gfs|ignite> <work dir> <raw wav>
set -e; cd "$(dirname "$0")/.."; m=$(ffmpeg -hide_banner -i "$3" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g(){ echo "$m" | grep "\"$1\"" | cut -d'"' -f4; }
ffmpeg -v error -y -framerate 24 -i "$2/pic-$1/%04d.jpg" -i "$3" -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh),aresample=48000" -vf "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -preset medium -crf 17 -c:a aac -b:a 256k -movflags +faststart "out/love-notes-$1.mp4"
