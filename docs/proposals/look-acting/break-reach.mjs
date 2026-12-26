// distances from the island's stopping point to the thing, with DESIGN 1.5's cap
const cap=.60, stop=.6
const rows=[['Dot place (hut post)',.9,.41],['Dot house post',.8,.41],['Dot wall stone (centre)',1.1,.41],['Dot till/plant/harvest (plot middle)',.8,.41],['Lantern store / shelve (board middle)',1.7,.81],['Kamemaru shelve (nose .75)',1.7,.75+.1],['Dot shelve',1.7,.41]]
for(const[n,st,re]of rows)console.log(n,'| stand to thing',st,'| short by, standing on the stand:',(st-re).toFixed(2),'| worst from the stop point needs a step of',(st+stop-re).toFixed(2),'cap',cap)
console.log('Kame rest drift',(.22*1.2).toFixed(3),'Rakko .6 s stop',(.35*.6).toFixed(3),'finish walk s: Dot',(.6/.6).toFixed(2),'Rakko',(.6/.35).toFixed(2),'Kame',(.6/.22).toFixed(2),'hungry',(.6/.132).toFixed(2))
