// Èxits dels 80 fins avui, per jugar sense haver de crear cap playlist.
const HITS = [
{
"title": "Billie Jean",
"artist": "Michael Jackson",
"uri": "spotify:track:7J1uxwnxfQLu4APicE5Rnj",
"ms": 293802
},
{
"title": "Take on Me",
"artist": "a-ha",
"uri": "spotify:track:2WfaOiMkCvy7F5fcp2zZ8L",
"ms": 225280
},
{
"title": "Girls Just Want to Have Fun",
"artist": "Cyndi Lauper",
"uri": "spotify:track:4y1LsJpmMti1PfRQV9AWWe",
"ms": 238120
},
{
"title": "Like a Virgin",
"artist": "Madonna",
"uri": "spotify:track:1ZPlNanZsJSPK5h9YZZFbZ",
"ms": 218626
},
{
"title": "I Wanna Dance with Somebody",
"artist": "Whitney Houston",
"uri": "spotify:track:2tUBqZG2AbRi7Q0BIrVrEj",
"ms": 292875
},
{
"title": "Hijo de la Luna",
"artist": "Mecano",
"uri": "spotify:track:7g3g2sqevicvurLTZ75JTA",
"ms": 259146
},
{
"title": "Boig per tu",
"artist": "Sau",
"uri": "spotify:track:532JxAFc5M6g3fbLJeI3D2",
"ms": 258000
},
{
"title": "The Final Countdown",
"artist": "Europe",
"uri": "spotify:track:3MrRksHupTVEQ7YbA0FsZK",
"ms": 310333
},
{
"title": "Escuela de calor",
"artist": "Radio Futura",
"uri": "spotify:track:7J0niAY0FLzGiCVJUREl88",
"ms": 210893
},
{
"title": "Eye of the Tiger",
"artist": "Survivor",
"uri": "spotify:track:2HHtWyy5CgaQbC7XSoOb0e",
"ms": 243773
},
{
"title": "Wake Me Up Before You Go-Go",
"artist": "Wham!",
"uri": "spotify:track:0ikz6tENMONtK6qGkOrU3c",
"ms": 231333
},
{
"title": "Sweet Dreams",
"artist": "Eurythmics",
"uri": "spotify:track:6zIfdCmmhPCX0cMquBsC37",
"ms": 292560
},
{
"title": "Africa",
"artist": "TOTO",
"uri": "spotify:track:2374M0fQpWi3dLnB54qaLX",
"ms": 295282
},
{
"title": "Chiquilla",
"artist": "Seguridad Social",
"uri": "spotify:track:4eJikwHYHJ3yMg1tvS1Mom",
"ms": 187999
},
{
"title": "Wonderwall",
"artist": "Oasis",
"uri": "spotify:track:1qPbGZqppFwLwcBC1JQ6Vr",
"ms": 258906
},
{
"title": "...Baby One More Time",
"artist": "Britney Spears",
"uri": "spotify:track:3MjUtNVVq3C8Fn0MP3zhXa",
"ms": 211066
},
{
"title": "Macarena",
"artist": "Los del Río",
"uri": "spotify:track:4Y6cDd4EPHcEbiUKdyvNwM",
"ms": 251293
},
{
"title": "I Want It That Way",
"artist": "Backstreet Boys",
"uri": "spotify:track:47BBI51FKFwOMlIiX6m8ya",
"ms": 213306
},
{
"title": "Livin' la Vida Loca",
"artist": "Ricky Martin",
"uri": "spotify:track:0Ph6L4l8dYUuXFmb71Ajnd",
"ms": 243160
},
{
"title": "La flaca",
"artist": "Jarabe de Palo",
"uri": "spotify:track:2LsbizbOeNa4x6qsi2jAMb",
"ms": 261200
},
{
"title": "Believe",
"artist": "Cher",
"uri": "spotify:track:2goLsvvODILDzeeiT4dAoR",
"ms": 239026
},
{
"title": "L'Empordà",
"artist": "Sopa de Cabra",
"uri": "spotify:track:1vzugDTXDgZCF0QQrzB5hX",
"ms": 159333
},
{
"title": "What Is Love",
"artist": "Haddaway",
"uri": "spotify:track:7JkZ2hQdDonRURJjlMuh8q",
"ms": 270373
},
{
"title": "Blue (Da Ba Dee)",
"artist": "Eiffel 65",
"uri": "spotify:track:7lMIJ4EFWRVoAIPDpeGyM3",
"ms": 219618
},
{
"title": "Mambo No. 5",
"artist": "Lou Bega",
"uri": "spotify:track:6x4tKaOzfNJpEJHySoiJcs",
"ms": 220293
},
{
"title": "Torero",
"artist": "Chayanne",
"uri": "spotify:track:709CndJJB3GTUhQD0LLFse",
"ms": 217426
},
{
"title": "Hey Ya!",
"artist": "Outkast",
"uri": "spotify:track:2PpruBYCo4H7WOBJ7Q2EwM",
"ms": 235213
},
{
"title": "Crazy in Love",
"artist": "Beyoncé",
"uri": "spotify:track:5IVuqXILoxVWvWEPm82Jxr",
"ms": 236133
},
{
"title": "In the End",
"artist": "Linkin Park",
"uri": "spotify:track:60a0Rd6pjrkxjPbaKzXjfq",
"ms": 216880
},
{
"title": "Seven Nation Army",
"artist": "The White Stripes",
"uri": "spotify:track:3dPQuX8Gs42Y7b454ybpMR",
"ms": 232106
},
{
"title": "Rosas",
"artist": "La Oreja de Van Gogh",
"uri": "spotify:track:4waqcUQWdj0yH26STWl2Rq",
"ms": 236506
},
{
"title": "Hips Don't Lie",
"artist": "Shakira",
"uri": "spotify:track:3d0WouFnFmr0K3kjeza3fF",
"ms": 220360
},
{
"title": "Viva la Vida",
"artist": "Coldplay",
"uri": "spotify:track:1mea3bSkSGXuIRvnydlB5b",
"ms": 242373
},
{
"title": "Zapatillas",
"artist": "El Canto del Loco",
"uri": "spotify:track:42VgiRyg0YjtRVLiPFNxPJ",
"ms": 172640
},
{
"title": "Waka Waka",
"artist": "Shakira",
"uri": "spotify:track:0W8nDs4H2cqxxAgszNMYO3",
"ms": 202653
},
{
"title": "Ai Se Eu Te Pego",
"artist": "Michel Teló",
"uri": "spotify:track:0INaMqjJJe1BZpnWuCxDzt",
"ms": 170893
},
{
"title": "Someone Like You",
"artist": "Adele",
"uri": "spotify:track:3bNv3VuUOKgrf5hu3YcuRo",
"ms": 285240
},
{
"title": "Jenifer",
"artist": "Els Catarres",
"uri": "spotify:track:7hiceWoDGGP4RadNyGxRdm",
"ms": 231160
},
{
"title": "Happy",
"artist": "Pharrell Williams",
"uri": "spotify:track:60nZcImufyMA1MKQY3dcCH",
"ms": 233306
},
{
"title": "Uptown Funk",
"artist": "Mark Ronson, Bruno Mars",
"uri": "spotify:track:1ZirXmrAbsCPVKTcq5VxqB",
"ms": 270840
},
{
"title": "Shape of You",
"artist": "Ed Sheeran",
"uri": "spotify:track:7qiZfU4dY1lWllzX7mPBI3",
"ms": 233712
},
{
"title": "Malamente",
"artist": "Rosalía",
"uri": "spotify:track:1B0BQaSRHxhI0AUlItY3LK",
"ms": 150027
},
{
"title": "Dákiti",
"artist": "Bad Bunny",
"uri": "spotify:track:47EiUVwUp4C9fGccaPuUCS",
"ms": 205090
},
{
"title": "La gent que estimo",
"artist": "Oques Grasses",
"uri": "spotify:track:6ICP7POZL5wikU6rviCLF3",
"ms": 239760
},
{
"title": "As It Was",
"artist": "Harry Styles",
"uri": "spotify:track:4Dvkj6JhhA12EX05fT7y2e",
"ms": 167303
},
{
"title": "Quevedo: Bzrp Music Sessions, Vol. 52",
"artist": "Bizarrap, Quevedo",
"uri": "spotify:track:2tTmW7RDtMQtBk7m2rYeSw",
"ms": 198937
},
{
"title": "Coti x Coti",
"artist": "The Tyets",
"uri": "spotify:track:6uwVwVdsXpOmq1BYY8rDtM",
"ms": 147726
},
{
"title": "Flowers",
"artist": "Miley Cyrus",
"uri": "spotify:track:7DSAEUvxU8FajXtRloy8M0",
"ms": 200600
},
{
"title": "Dance the Night",
"artist": "Dua Lipa",
"uri": "spotify:track:11C4y2Yz1XbHmaQwO06s9f",
"ms": 176579
},
{
"title": "APT.",
"artist": "ROSÉ, Bruno Mars",
"uri": "spotify:track:5vNRhkKd0yEAg8suGBpjeY",
"ms": 169917
},
{
"title": "DtMF",
"artist": "Bad Bunny",
"uri": "spotify:track:3sK8wGT43QFpWrvNQsrQya",
"ms": 237117
}
];
