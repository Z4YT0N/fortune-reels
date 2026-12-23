# The last step: the master and its QA, then the web file (two passes, under 15 MB) and a harsh copy to test the illusion on.
# bash ../../engine/tools/slot.sh render bash tools/final.sh            all frames
# bash ../../engine/tools/slot.sh look bash tools/final.sh --skip-frames  only the encodes, from the finished chunks
set -e
node tools/render.mjs --jobs 2 --sub 1 --grain 0 --no-web --no-covers "$@"
M=out/fc-qatwa-dots.mp4; P=.cache/render/2pass; FLAT="lutyuv=u='if(lt(abs(val-128),7),129,val)':v='if(lt(abs(val-128),7),127,val)'"; V="-c:v libx264 -profile:v high -pix_fmt yuv420p -r 30 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv"
ffmpeg -v error -y -i $M -vf "$FLAT" $V -preset slow -b:v 4100k -maxrate 9M -bufsize 14M -pass 1 -passlogfile $P -an -f null -
ffmpeg -v error -y -i $M -vf "$FLAT" $V -preset slow -b:v 4100k -maxrate 9M -bufsize 14M -pass 2 -passlogfile $P -c:a copy -movflags +faststart out/web.partial.mp4 && mv -f out/web.partial.mp4 out/fc-qatwa-dots-web.mp4
ffmpeg -v error -y -i out/fc-qatwa-dots-web.mp4 -vf scale=720:-2 $V -preset veryfast -b:v 1600k -maxrate 2400k -bufsize 3200k -an out/harsh.mp4
ls -la out/*.mp4
