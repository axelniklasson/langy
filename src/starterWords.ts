/**
 * A starter list of everyday words and phrases, ordered roughly by how soon a
 * beginner needs them. Each line is "English = Swedish". The seeder walks
 * through the list so a course can be filled quickly: the meaning is given,
 * the learner supplies the word and a recording.
 */

export interface StarterCategory {
  key: string;
  en: string;
  sv: string;
}

export interface StarterWord {
  /** Stable id, stored on the glossary word so the seeder knows what is done. */
  id: string;
  category: string;
  en: string;
  sv: string;
}

const LISTS: { category: StarterCategory; lines: string }[] = [
  {
    category: { key: "phrases", en: "Phrases", sv: "Fraser" },
    lines: `
hello = hej
goodbye = hej då
thank you = tack
you're welcome = varsågod
yes = ja
no = nej
please = snälla
sorry = förlåt
excuse me = ursäkta
okay = okej
good morning = god morgon
good night = god natt
how are you? = hur mår du?
I'm fine = jag mår bra
have you eaten? = har du ätit?
what is your name? = vad heter du?
my name is … = jag heter …
nice to meet you = trevligt att träffas
I don't understand = jag förstår inte
I don't know = jag vet inte
can you say that again? = kan du säga det igen?
speak slowly = prata långsamt
what does this mean? = vad betyder det här?
how do you say …? = hur säger man …?
I'm hungry = jag är hungrig
I'm full = jag är mätt
it tastes good = det smakar gott
come and eat = kom och ät
how much is it? = vad kostar det?
where is the toilet? = var är toaletten?
no problem = inga problem
let's go = nu går vi
wait a moment = vänta lite
be careful = var försiktig
see you later = vi ses
welcome = välkommen
cheers = skål!
happy new year = gott nytt år
I love you = jag älskar dig
`,
  },
  {
    category: { key: "people", en: "People and pronouns", sv: "Personer och pronomen" },
    lines: `
I = jag
you = du
he = han
she = hon
it = den / det
we = vi
you (plural) = ni
they = de
my = min
your = din
this = den här
that = den där
here = här
there = där
person = person
people = människor
man = man
woman = kvinna
child = barn
boy = pojke
girl = flicka
baby = bebis
friend = vän
everyone = alla
someone = någon
nobody = ingen
self = själv
teacher = lärare
student = elev
doctor = läkare
boss = chef
neighbour = granne
guest = gäst
`,
  },
  {
    category: { key: "family", en: "Family", sv: "Familj" },
    lines: `
family = familj
mother = mamma
father = pappa
parents = föräldrar
older brother = storebror
younger brother = lillebror
older sister = storasyster
younger sister = lillasyster
sibling = syskon
son = son
daughter = dotter
husband = make
wife = fru
grandmother (father's mother) = farmor
grandfather (father's father) = farfar
grandmother (mother's mother) = mormor
grandfather (mother's father) = morfar
grandchild = barnbarn
uncle = farbror / morbror
aunt = faster / moster
cousin = kusin
relative = släkting
mother-in-law = svärmor
father-in-law = svärfar
boyfriend = pojkvän
girlfriend = flickvän
married = gift
`,
  },
  {
    category: { key: "small-words", en: "Questions and small words", sv: "Frågor och småord" },
    lines: `
what = vad
who = vem
where = var
when = när
why = varför
how = hur
which = vilken
how many = hur många
and = och
or = eller
but = men
because = eftersom
if = om
with = med
without = utan
also = också
not = inte
very = väldigt
a little = lite
a lot = mycket
everything = allt
some = några
more = mer
less = mindre
only = bara
maybe = kanske
of course = självklart
already = redan
still = fortfarande
again = igen
together = tillsammans
there is = det finns
there isn't = det finns inte
in = i
on = på
under = under
in front of = framför
behind = bakom
beside = bredvid
from = från
to = till
for = för
`,
  },
  {
    category: { key: "verbs", en: "Common verbs", sv: "Vanliga verb" },
    lines: `
to be = vara
to have = ha
to do = göra
to go = åka
to come = komma
to eat = äta
to drink = dricka
to sleep = sova
to want = vilja
to need = behöva
to like = tycka om
to love = älska
can = kunna
must = måste
to know = veta
to understand = förstå
to think = tänka
to speak = prata
to say = säga
to ask = fråga
to answer = svara
to tell = berätta
to see = se
to look = titta
to hear = höra
to listen = lyssna
to give = ge
to take = ta
to buy = köpa
to sell = sälja
to pay = betala
to use = använda
to work = arbeta
to play = leka
to rest = vila
to wait = vänta
to help = hjälpa
to find = hitta
to look for = leta efter
to lose = tappa bort
to open = öppna
to close = stänga
to start = börja
to stop = sluta
to finish = bli klar
to walk = gå
to run = springa
to sit = sitta
to stand = stå
to wake up = vakna
to get up = stiga upp
to go home = gå hem
to come back = komma tillbaka
to arrive = komma fram
to leave = åka iväg
to live (somewhere) = bo
to stay = stanna
to meet = träffa
to visit = hälsa på
to call (phone) = ringa
to send = skicka
to bring = ta med
to carry = bära
to put = lägga
to remember = komma ihåg
to forget = glömma
to learn = lära sig
to teach = lära ut
to read = läsa
to write = skriva
to count = räkna
to cook = laga mat
to boil = koka
to fry = steka
to cut = skära
to taste = smaka
to wash = tvätta
to shower = duscha
to clean = städa
to put on (clothes) = ta på sig
to take off (clothes) = ta av sig
to drive = köra
to cycle = cykla
to fly = flyga
to swim = simma
to sing = sjunga
to dance = dansa
to laugh = skratta
to cry = gråta
to smile = le
to feel = känna
to hurt = göra ont
to try = försöka
to choose = välja
to change = byta
to repair = reparera
to break = gå sönder
to fall = ramla
to throw = kasta
to borrow = låna
to believe = tro
to hope = hoppas
to worry = oroa sig
to celebrate = fira
to win = vinna
to grow = växa
to be born = födas
to die = dö
`,
  },
  {
    category: { key: "describing", en: "Describing words", sv: "Beskrivande ord" },
    lines: `
good = bra
bad = dålig
big = stor
small = liten
long = lång
short = kort
high = hög
low = låg
new = ny
old = gammal
young = ung
hot = varm
cold = kall
cool = sval
fast = snabb
slow = långsam
early = tidig
late = sen
near = nära
far = långt bort
expensive = dyr
cheap = billig
easy = lätt
difficult = svår
heavy = tung
light (not heavy) = lätt (inte tung)
clean = ren
dirty = smutsig
full (not empty) = full
empty = tom
open = öppen
closed = stängd
right (correct) = rätt
wrong = fel
same = samma
different = annorlunda
important = viktig
beautiful = vacker
ugly = ful
happy = glad
sad = ledsen
angry = arg
tired = trött
sick = sjuk
healthy = frisk
hungry = hungrig
thirsty = törstig
scared = rädd
busy = upptagen
free (not busy) = ledig
strong = stark
weak = svag
fat = tjock
thin = smal
rich = rik
poor = fattig
clever = smart
stupid = dum
kind = snäll
funny = rolig
boring = tråkig
dangerous = farlig
safe = säker
quiet = tyst
noisy = högljudd
delicious = god
sweet = söt
sour = sur
salty = salt (smak)
spicy = kryddstark
bitter = bitter
fresh = färsk
wet = blöt
dry = torr
hard = hård
soft = mjuk
dark = mörk
bright = ljus
`,
  },
  {
    category: { key: "colours", en: "Colours", sv: "Färger" },
    lines: `
colour = färg
red = röd
blue = blå
green = grön
yellow = gul
black = svart
white = vit
orange (colour) = orange
pink = rosa
brown = brun
grey = grå
purple = lila
`,
  },
  {
    category: { key: "numbers", en: "Numbers", sv: "Siffror" },
    lines: `
zero = noll
one = ett
two = två
three = tre
four = fyra
five = fem
six = sex
seven = sju
eight = åtta
nine = nio
ten = tio
eleven = elva
twelve = tolv
twenty = tjugo
thirty = trettio
forty = fyrtio
fifty = femtio
one hundred = hundra
one thousand = tusen
ten thousand = tiotusen
half = hälften
first = första
second = andra
last = sista
number = nummer
`,
  },
  {
    category: { key: "time", en: "Time", sv: "Tid" },
    lines: `
today = i dag
tomorrow = i morgon
yesterday = i går
now = nu
later = senare
soon = snart
before = innan
after = efter
always = alltid
often = ofta
sometimes = ibland
never = aldrig
a long time = länge
morning = morgon
noon = mitt på dagen
afternoon = eftermiddag
evening = kväll
night = natt
day = dag
week = vecka
month = månad
year = år
hour = timme
minute = minut
time = tid
what time is it? = vad är klockan?
Monday = måndag
Tuesday = tisdag
Wednesday = onsdag
Thursday = torsdag
Friday = fredag
Saturday = lördag
Sunday = söndag
weekend = helg
this year = i år
last year = förra året
next year = nästa år
birthday = födelsedag
festival = högtid
Chinese New Year = kinesiskt nyår
spring = vår
summer = sommar
autumn = höst
winter = vinter
`,
  },
  {
    category: { key: "food", en: "Food and drink", sv: "Mat och dryck" },
    lines: `
food = mat
water = vatten
rice = ris
rice porridge = risgröt
noodles = nudlar
bread = bröd
meat = kött
chicken (meat) = kyckling
pork = fläskkött
beef = nötkött
duck = anka
fish = fisk
shrimp = räkor
crab = krabba
egg = ägg
tofu = tofu
vegetables = grönsaker
fruit = frukt
coconut = kokosnöt
banana = banan
mango = mango
apple = äpple
orange (fruit) = apelsin
watermelon = vattenmelon
soup = soppa
tea = te
coffee = kaffe
milk = mjölk
juice = juice
beer = öl
liquor = sprit
ice = is
sugar = socker
salt = salt
oil = olja
soy sauce = soja
chili = chili
garlic = vitlök
ginger = ingefära
onion = lök
breakfast = frukost
lunch = lunch
dinner = middag
snack = mellanmål
dessert = efterrätt
bowl = skål
plate = tallrik
chopsticks = ätpinnar
spoon = sked
knife = kniv
cup = kopp
bottle = flaska
restaurant = restaurang
menu = meny
the bill = notan
`,
  },
  {
    category: { key: "home", en: "Home and things", sv: "Hem och saker" },
    lines: `
home = hem
house = hus
room = rum
door = dörr
window = fönster
bed = säng
table = bord
chair = stol
kitchen = kök
bathroom = badrum
key = nyckel
lamp = lampa
fan = fläkt
air conditioning = luftkonditionering
fridge = kylskåp
stove = spis
washing machine = tvättmaskin
television = teve
phone = telefon
computer = dator
charger = laddare
internet = internet
clothes = kläder
shirt = skjorta
trousers = byxor
shoes = skor
hat = hatt
bag = väska
umbrella = paraply
glasses = glasögon
book = bok
pen = penna
paper = papper
photo = foto
thing = sak
gift = present
soap = tvål
towel = handduk
toothbrush = tandborste
blanket = filt
pillow = kudde
box = låda
scissors = sax
rubbish = sopor
`,
  },
  {
    category: { key: "places", en: "Places and travel", sv: "Platser och resor" },
    lines: `
place = plats
country = land
city = stad
village = by
road = väg
market = marknad
shop = affär
supermarket = mataffär
school = skola
hospital = sjukhus
bank = bank
hotel = hotell
temple = tempel
airport = flygplats
station = station
beach = strand
park = park
workplace = jobb
home town = hemstad
car = bil
bus = buss
taxi = taxi
train = tåg
airplane = flygplan
boat = båt
bicycle = cykel
scooter = moped
ticket = biljett
passport = pass
map = karta
left = vänster
right (direction) = höger
straight ahead = rakt fram
up = upp
down = ner
outside = ute
inside = inne
north = norr
south = söder
east = öster
west = väster
abroad = utomlands
China = Kina
Hainan = Hainan
Sweden = Sverige
`,
  },
  {
    category: { key: "money", en: "Money and shopping", sv: "Pengar och shopping" },
    lines: `
money = pengar
price = pris
cash = kontanter
change (money back) = växel
wallet = plånbok
salary = lön
discount = rabatt
receipt = kvitto
free (no cost) = gratis
too expensive = för dyrt
a bit cheaper = lite billigare
I want this one = jag vill ha den här
`,
  },
  {
    category: { key: "body", en: "Body and health", sv: "Kropp och hälsa" },
    lines: `
body = kropp
head = huvud
hair = hår
face = ansikte
eye = öga
ear = öra
nose = näsa
mouth = mun
tooth = tand
tongue = tunga
neck = hals
shoulder = axel
arm = arm
hand = hand
finger = finger
stomach = mage
back (body) = rygg
leg = ben
foot = fot
knee = knä
heart = hjärta
skin = hud
blood = blod
medicine = medicin
pain = smärta
fever = feber
cough = hosta
a cold = förkylning
headache = huvudvärk
`,
  },
  {
    category: { key: "nature", en: "Nature and animals", sv: "Natur och djur" },
    lines: `
weather = väder
sun = sol
moon = måne
star = stjärna
sky = himmel
cloud = moln
rain = regn
wind = vind
typhoon = tyfon
it's raining = det regnar
it's hot today = det är varmt i dag
sea = hav
river = flod
mountain = berg
island = ö
sand = sand
stone = sten
fire = eld
tree = träd
flower = blomma
grass = gräs
animal = djur
dog = hund
cat = katt
bird = fågel
pig = gris
cow = ko
hen = höna
horse = häst
monkey = apa
snake = orm
mouse = mus
mosquito = mygga
dragon = drake
`,
  },
];

export const STARTER_CATEGORIES: StarterCategory[] = LISTS.map((list) => list.category);

export const STARTER_WORDS: StarterWord[] = LISTS.flatMap(({ category, lines }) =>
  lines
    .trim()
    .split("\n")
    .map((line) => {
      const [en, sv] = line.split(" = ").map((part) => part.trim());
      return { id: `${category.key}/${en}`, category: category.key, en, sv };
    }),
);

/** The entry's text in a language, when the list has it. */
export function starterText(word: StarterWord, languageCode: string): string | undefined {
  return languageCode === "en" ? word.en : languageCode === "sv" ? word.sv : undefined;
}
