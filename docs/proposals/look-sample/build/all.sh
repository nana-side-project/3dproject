# every delivered picture, one after another
cd "$(dirname "$0")/.."; export NB=1 TO=580; s(){ bash build/s.sh "$@"; }
s "morning.png,t=2&time=7:20" "late-morning.png,t=2&time=9:40&count=1" "evening.png,t=2&time=17:20" "overcast.png,t=2&time=9:40&weather=kumori"
s "night.png,t=2&time=22:30&count=1" "moonless.png,t=2&time=3:00" "close-late-morning.png,t=2&time=9:40&view=close&count=1" "close-evening.png,t=2&time=17:20&view=close"
s "walk-evening.png,t=3&time=17:20&dot=walk" "felled.png,t=2&time=9:40&tree=0" "hut-overcast.png,t=2&time=9:40&weather=kumori&tree=0&hut=4" "hut-evening.png,t=2&time=17:20&tree=0&hut=4"
