/**
 * Bundled hymn catalogue: TEXTS ONLY. Every lyric here is a public-domain text (author died long ago and the text was published well before 1930,
 * so it is free of copyright in the United States). No recordings are bundled: sound recordings and modern arrangements are separately
 * copyrighted, so users attach their own licensed or public-domain audio with "Import audio". Stanzas are abridged to the best-known ones.
 */
export const HYMN_COLLECTIONS: { id: string; name: string }[] = [
  { id: "traditional", name: "Traditional Christian Hymns" }, { id: "gospel", name: "Gospel Hymns" }, { id: "grace", name: "Hymns of Grace" },
  { id: "repentance", name: "Hymns of Repentance" }, { id: "gratitude", name: "Hymns of Gratitude" }, { id: "salvation", name: "Hymns of Salvation" },
  { id: "heaven", name: "Hymns of Heaven" }, { id: "cross", name: "Hymns of the Cross" }, { id: "worship", name: "Hymns of Worship" },
  { id: "spirit", name: "Hymns of the Holy Spirit" }, { id: "comfort", name: "Hymns of Comfort" }, { id: "faith", name: "Hymns of Faith" },
];

export interface HymnSeed { slug: string; title: string; author: string; year: number; collection: string; themes: string; lyrics: string }

export const HYMNS: HymnSeed[] = [
  { slug: "amazing-grace", title: "Amazing Grace", author: "John Newton", year: 1779, collection: "grace", themes: "grace forgiveness salvation redemption mercy freedom addiction",
    lyrics: `Amazing grace! how sweet the sound,
That saved a wretch like me!
I once was lost, but now am found,
Was blind, but now I see.

'Twas grace that taught my heart to fear,
And grace my fears relieved;
How precious did that grace appear
The hour I first believed!

Through many dangers, toils, and snares,
I have already come;
'Tis grace hath brought me safe thus far,
And grace will lead me home.` },
  { slug: "it-is-well", title: "It Is Well with My Soul", author: "Horatio G. Spafford", year: 1873, collection: "comfort", themes: "peace suffering trial grief faith trust hope difficult seasons loss",
    lyrics: `When peace like a river attendeth my way,
When sorrows like sea billows roll;
Whatever my lot, Thou hast taught me to say,
It is well, it is well with my soul.

It is well (it is well),
With my soul (with my soul),
It is well, it is well with my soul.

My sin, oh, the bliss of this glorious thought!
My sin, not in part but the whole,
Is nailed to the cross, and I bear it no more,
Praise the Lord, praise the Lord, O my soul!` },
  { slug: "when-i-survey", title: "When I Survey the Wondrous Cross", author: "Isaac Watts", year: 1707, collection: "cross", themes: "cross sacrifice humility love salvation pride atonement",
    lyrics: `When I survey the wondrous cross
On which the Prince of glory died,
My richest gain I count but loss,
And pour contempt on all my pride.

Forbid it, Lord, that I should boast,
Save in the death of Christ my God;
All the vain things that charm me most,
I sacrifice them to His blood.

Were the whole realm of nature mine,
That were a present far too small;
Love so amazing, so divine,
Demands my soul, my life, my all.` },
  { slug: "rock-of-ages", title: "Rock of Ages", author: "Augustus M. Toplady", year: 1763, collection: "salvation", themes: "salvation refuge cleansing sin repentance temptation addiction forgiveness",
    lyrics: `Rock of Ages, cleft for me,
Let me hide myself in Thee;
Let the water and the blood,
From Thy wounded side which flowed,
Be of sin the double cure;
Save from wrath and make me pure.

Not the labor of my hands
Can fulfill Thy law's demands;
Could my zeal no respite know,
Could my tears forever flow,
All for sin could not atone;
Thou must save, and Thou alone.

Nothing in my hand I bring,
Simply to Thy cross I cling;
Naked, come to Thee for dress;
Helpless, look to Thee for grace;
Foul, I to the fountain fly;
Wash me, Savior, or I die.` },
  { slug: "holy-holy-holy", title: "Holy, Holy, Holy!", author: "Reginald Heber", year: 1826, collection: "worship", themes: "worship holiness trinity praise wisdom reverence",
    lyrics: `Holy, holy, holy! Lord God Almighty!
Early in the morning our song shall rise to Thee;
Holy, holy, holy! merciful and mighty!
God in three Persons, blessed Trinity!

Holy, holy, holy! all the saints adore Thee,
Casting down their golden crowns around the glassy sea;
Cherubim and seraphim falling down before Thee,
Which wert, and art, and evermore shalt be.` },
  { slug: "just-as-i-am", title: "Just As I Am", author: "Charlotte Elliott", year: 1835, collection: "repentance", themes: "repentance forgiveness guilt shame welcome grace invitation acceptance",
    lyrics: `Just as I am, without one plea,
But that Thy blood was shed for me,
And that Thou bidd'st me come to Thee,
O Lamb of God, I come, I come.

Just as I am, and waiting not
To rid my soul of one dark blot,
To Thee whose blood can cleanse each spot,
O Lamb of God, I come, I come.

Just as I am, Thou wilt receive,
Wilt welcome, pardon, cleanse, relieve;
Because Thy promise I believe,
O Lamb of God, I come, I come.` },
  { slug: "nothing-but-the-blood", title: "Nothing but the Blood", author: "Robert Lowry", year: 1876, collection: "salvation", themes: "cleansing forgiveness cross salvation pride guilt shame",
    lyrics: `What can wash away my sin?
Nothing but the blood of Jesus;
What can make me whole again?
Nothing but the blood of Jesus.

Oh! precious is the flow
That makes me white as snow;
No other fount I know,
Nothing but the blood of Jesus.` },
  { slug: "blessed-assurance", title: "Blessed Assurance", author: "Fanny J. Crosby", year: 1873, collection: "faith", themes: "assurance faith joy trust patience perseverance praise",
    lyrics: `Blessed assurance, Jesus is mine!
Oh, what a foretaste of glory divine!
Heir of salvation, purchase of God,
Born of His Spirit, washed in His blood.

This is my story, this is my song,
Praising my Savior all the day long;
This is my story, this is my song,
Praising my Savior all the day long.` },
  { slug: "come-thou-fount", title: "Come, Thou Fount of Every Blessing", author: "Robert Robinson", year: 1758, collection: "gratitude", themes: "gratitude grace mercy praise forgiveness wandering",
    lyrics: `Come, Thou Fount of every blessing,
Tune my heart to sing Thy grace;
Streams of mercy, never ceasing,
Call for songs of loudest praise.
Teach me some melodious sonnet,
Sung by flaming tongues above;
Praise the mount, I'm fixed upon it,
Mount of Thy redeeming love.

Prone to wander, Lord, I feel it,
Prone to leave the God I love;
Here's my heart, O take and seal it,
Seal it for Thy courts above.` },
  { slug: "a-mighty-fortress", title: "A Mighty Fortress Is Our God", author: "Martin Luther (tr. Frederic H. Hedge, 1853)", year: 1529, collection: "faith", themes: "fear refuge spiritual warfare faith strength trust courage",
    lyrics: `A mighty fortress is our God,
A bulwark never failing;
Our helper He, amid the flood
Of mortal ills prevailing.
For still our ancient foe
Doth seek to work us woe;
His craft and power are great,
And, armed with cruel hate,
On earth is not his equal.

Did we in our own strength confide,
Our striving would be losing;
Were not the right Man on our side,
The Man of God's own choosing.
Dost ask who that may be?
Christ Jesus, it is He;
Lord Sabaoth, His name,
From age to age the same,
And He must win the battle.` },
  { slug: "abide-with-me", title: "Abide with Me", author: "Henry F. Lyte", year: 1847, collection: "comfort", themes: "comfort evening loneliness fear death presence help",
    lyrics: `Abide with me; fast falls the eventide;
The darkness deepens; Lord, with me abide.
When other helpers fail and comforts flee,
Help of the helpless, O abide with me.

I need Thy presence every passing hour;
What but Thy grace can foil the tempter's power?
Who, like Thyself, my guide and stay can be?
Through cloud and sunshine, O abide with me.` },
  { slug: "nearer-my-god", title: "Nearer, My God, to Thee", author: "Sarah F. Adams", year: 1841, collection: "comfort", themes: "prayer nearness trial comfort hope longing",
    lyrics: `Nearer, my God, to Thee, nearer to Thee!
E'en though it be a cross that raiseth me;
Still all my song shall be,
Nearer, my God, to Thee,
Nearer, my God, to Thee, nearer to Thee!

Though like the wanderer, the sun gone down,
Darkness be over me, my rest a stone;
Yet in my dreams I'd be
Nearer, my God, to Thee,
Nearer, my God, to Thee, nearer to Thee!` },
  { slug: "what-a-friend", title: "What a Friend We Have in Jesus", author: "Joseph M. Scriven", year: 1855, collection: "gospel", themes: "prayer friendship burdens comfort temptation trouble",
    lyrics: `What a friend we have in Jesus,
All our sins and griefs to bear!
What a privilege to carry
Everything to God in prayer!
Oh, what peace we often forfeit,
Oh, what needless pain we bear,
All because we do not carry
Everything to God in prayer!

Have we trials and temptations?
Is there trouble anywhere?
We should never be discouraged;
Take it to the Lord in prayer.
Can we find a friend so faithful
Who will all our sorrows share?
Jesus knows our every weakness;
Take it to the Lord in prayer.` },
  { slug: "breathe-on-me", title: "Breathe on Me, Breath of God", author: "Edwin Hatch", year: 1878, collection: "spirit", themes: "holy spirit renewal purity life love",
    lyrics: `Breathe on me, Breath of God,
Fill me with life anew,
That I may love what Thou dost love,
And do what Thou wouldst do.

Breathe on me, Breath of God,
Until my heart is pure,
Until with Thee I will one will,
To do and to endure.` },
  { slug: "spirit-of-god-descend", title: "Spirit of God, Descend upon My Heart", author: "George Croly", year: 1854, collection: "spirit", themes: "holy spirit prayer discipline obedience integrity transformation",
    lyrics: `Spirit of God, descend upon my heart;
Wean it from earth, through all its pulses move;
Stoop to my weakness, mighty as Thou art,
And make me love Thee as I ought to love.

Hast Thou not bid me love Thee, God and King?
All, all Thine own, soul, heart and strength and mind.
I see Thy cross; there teach my heart to cling:
O let me seek Thee, and O let me find.` },
  { slug: "now-thank-we-all", title: "Now Thank We All Our God", author: "Martin Rinkart (tr. Catherine Winkworth, 1858)", year: 1636, collection: "gratitude", themes: "thanksgiving gratitude praise joy blessing",
    lyrics: `Now thank we all our God
With heart and hands and voices,
Who wondrous things hath done,
In whom His world rejoices;
Who, from our mothers' arms,
Hath blessed us on our way
With countless gifts of love,
And still is ours today.` },
  { slug: "for-the-beauty", title: "For the Beauty of the Earth", author: "Folliott S. Pierpoint", year: 1864, collection: "gratitude", themes: "gratitude creation thanksgiving beauty praise",
    lyrics: `For the beauty of the earth,
For the glory of the skies,
For the love which from our birth
Over and around us lies;
Lord of all, to Thee we raise
This our hymn of grateful praise.

For the joy of ear and eye,
For the heart and mind's delight,
For the mystic harmony
Linking sense to sound and sight;
Lord of all, to Thee we raise
This our hymn of grateful praise.` },
  { slug: "there-is-a-fountain", title: "There Is a Fountain Filled with Blood", author: "William Cowper", year: 1772, collection: "cross", themes: "cross cleansing salvation forgiveness blood redemption",
    lyrics: `There is a fountain filled with blood
Drawn from Immanuel's veins;
And sinners, plunged beneath that flood,
Lose all their guilty stains.

Lose all their guilty stains,
Lose all their guilty stains;
And sinners, plunged beneath that flood,
Lose all their guilty stains.` },
  { slug: "o-for-a-thousand", title: "O for a Thousand Tongues to Sing", author: "Charles Wesley", year: 1739, collection: "traditional", themes: "praise worship humility name of jesus joy",
    lyrics: `O for a thousand tongues to sing
My great Redeemer's praise,
The glories of my God and King,
The triumphs of His grace!

Jesus! the name that charms our fears,
That bids our sorrows cease;
'Tis music in the sinner's ears,
'Tis life, and health, and peace.` },
  { slug: "jesus-lover-of-my-soul", title: "Jesus, Lover of My Soul", author: "Charles Wesley", year: 1740, collection: "traditional", themes: "refuge comfort temptation storm trust prayer",
    lyrics: `Jesus, Lover of my soul,
Let me to Thy bosom fly,
While the nearer waters roll,
While the tempest still is high;
Hide me, O my Savior, hide,
Till the storm of life is past;
Safe into the haven guide,
O receive my soul at last.

Other refuge have I none;
Hangs my helpless soul on Thee;
Leave, ah! leave me not alone,
Still support and comfort me.` },
  { slug: "all-hail-the-power", title: "All Hail the Power of Jesus' Name", author: "Edward Perronet", year: 1779, collection: "worship", themes: "worship praise crown kingship adoration",
    lyrics: `All hail the power of Jesus' name!
Let angels prostrate fall;
Bring forth the royal diadem,
And crown Him Lord of all.

Let every kindred, every tribe,
On this terrestrial ball,
To Him all majesty ascribe,
And crown Him Lord of all.` },
  { slug: "praise-to-the-lord", title: "Praise to the Lord, the Almighty", author: "Joachim Neander (tr. Catherine Winkworth, 1863)", year: 1680, collection: "worship", themes: "praise worship gratitude creation provision",
    lyrics: `Praise to the Lord, the Almighty, the King of creation!
O my soul, praise Him, for He is thy health and salvation!
All ye who hear,
Now to His temple draw near;
Join me in glad adoration.

Praise to the Lord, who o'er all things so wondrously reigneth,
Shelters thee under His wings, yea, so gently sustaineth!
Hast thou not seen
How thy desires e'er have been
Granted in what He ordaineth?` },
  { slug: "o-love-that-wilt-not", title: "O Love That Wilt Not Let Me Go", author: "George Matheson", year: 1882, collection: "comfort", themes: "love comfort suffering hope trust difficult seasons joy",
    lyrics: `O Love that wilt not let me go,
I rest my weary soul in Thee;
I give Thee back the life I owe,
That in Thine ocean depths its flow
May richer, fuller be.

O Joy that seekest me through pain,
I cannot close my heart to Thee;
I trace the rainbow through the rain,
And feel the promise is not vain
That morn shall tearless be.` },
  { slug: "have-thine-own-way", title: "Have Thine Own Way, Lord", author: "Adelaide A. Pollard", year: 1907, collection: "repentance", themes: "surrender obedience humility yielding transformation",
    lyrics: `Have Thine own way, Lord! Have Thine own way!
Thou art the Potter, I am the clay.
Mold me and make me after Thy will,
While I am waiting, yielded and still.

Have Thine own way, Lord! Have Thine own way!
Hold o'er my being absolute sway!
Fill with Thy Spirit till all shall see
Christ only, always, living in me.` },
  { slug: "i-need-thee", title: "I Need Thee Every Hour", author: "Annie S. Hawks", year: 1872, collection: "gospel", themes: "dependence temptation prayer help comfort",
    lyrics: `I need Thee every hour, most gracious Lord;
No tender voice like Thine can peace afford.

I need Thee, O I need Thee;
Every hour I need Thee;
O bless me now, my Savior,
I come to Thee.

I need Thee every hour; stay Thou nearby;
Temptations lose their power when Thou art nigh.` },
  { slug: "softly-and-tenderly", title: "Softly and Tenderly Jesus Is Calling", author: "Will L. Thompson", year: 1880, collection: "repentance", themes: "invitation repentance return welcome mercy",
    lyrics: `Softly and tenderly Jesus is calling,
Calling for you and for me;
See, on the portals He's waiting and watching,
Watching for you and for me.

Come home, come home,
Ye who are weary, come home;
Earnestly, tenderly, Jesus is calling,
Calling, O sinner, come home!` },
  { slug: "standing-on-the-promises", title: "Standing on the Promises", author: "R. Kelso Carter", year: 1886, collection: "gospel", themes: "promises faith spiritual warfare perseverance trust",
    lyrics: `Standing on the promises of Christ my King,
Through eternal ages let His praises ring;
Glory in the highest, I will shout and sing,
Standing on the promises of God.

Standing, standing,
Standing on the promises of God my Savior;
Standing, standing,
I'm standing on the promises of God.` },
  { slug: "trust-and-obey", title: "Trust and Obey", author: "John H. Sammis", year: 1887, collection: "gospel", themes: "obedience trust discipline integrity faith",
    lyrics: `When we walk with the Lord
In the light of His Word,
What a glory He sheds on our way!
While we do His good will,
He abides with us still,
And with all who will trust and obey.

Trust and obey, for there's no other way
To be happy in Jesus, but to trust and obey.` },
  { slug: "sweet-by-and-by", title: "In the Sweet By and By", author: "Sanford F. Bennett", year: 1868, collection: "heaven", themes: "heaven hope eternal rest comfort",
    lyrics: `There's a land that is fairer than day,
And by faith we can see it afar;
For the Father waits over the way
To prepare us a dwelling place there.

In the sweet by and by,
We shall meet on that beautiful shore;
In the sweet by and by,
We shall meet on that beautiful shore.` },
  { slug: "jerusalem-the-golden", title: "Jerusalem the Golden", author: "Bernard of Cluny (tr. John Mason Neale, 1851)", year: 1145, collection: "heaven", themes: "heaven hope eternal city joy longing",
    lyrics: `Jerusalem the golden,
With milk and honey blest,
Beneath thy contemplation
Sink heart and voice oppressed.
I know not, oh, I know not,
What joys await us there,
What radiancy of glory,
What bliss beyond compare.` },
  { slug: "be-thou-my-vision", title: "Be Thou My Vision", author: "Ancient Irish (tr. Eleanor H. Hull, 1912)", year: 1912, collection: "traditional", themes: "wisdom guidance worship devotion vision presence",
    lyrics: `Be Thou my Vision, O Lord of my heart;
Naught be all else to me, save that Thou art;
Thou my best Thought, by day or by night,
Waking or sleeping, Thy presence my light.

Be Thou my Wisdom, and Thou my true Word;
I ever with Thee and Thou with me, Lord;
Thou my great Father, I Thy true son;
Thou in me dwelling, and I with Thee one.` },
];

export const HYMN_LICENSE = "Lyrics: public domain (text published before 1930; author deceased). No recording is bundled; import a licensed or public-domain recording to play audio.";
