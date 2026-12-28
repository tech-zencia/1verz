import sys
from PIL import Image
L=sys.argv[1].split(',')
for k in range(0,len(L),4):
    r=L[k:k+4];I=Image.new('RGB',(1640,490*((len(r)+1)//2)))
    for i,n in enumerate(r): I.paste(Image.open(f'oc{n}.jpg').resize((820,487)),(i%2*820,i//2*490))
    I.save(f'ocs{k//4}.jpg')
