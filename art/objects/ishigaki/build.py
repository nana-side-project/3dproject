import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
# Four broken blocks of coral rock; no foot, no top, no moss: the island turns them any way up.
def build(o):
    for s,seed,size,k,tone,st in(('a',52,(.24,.23,.225),10,(.98,.98,.95),.6),('b',57,(.235,.24,.225),13,(1.06,1.04,.98),.45),('c',63,(.24,.225,.24),9,(.92,.94,.92),.75),('d',71,(.23,.24,.235),15,(1.02,1.0,.95),.55)):
        p,F,c=boulder(seed,size,facets=k,tone=tone,stain=st,pits=.85,off=(.80,.93),lump=.03); blocks(o,s,p,F,c); o.fit(s,('near','mid')); tuck(o,s,most=.02)
