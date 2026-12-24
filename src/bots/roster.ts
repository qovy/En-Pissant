import type { AvatarSpec } from './avatarParts'
import { lines, type Lines } from './lines'
import type { Bot, Style } from './types'

export interface RosterBot extends Bot {
  lines: Lines
}

type Look = [AvatarSpec['body'], AvatarSpec['eyes'], AvatarSpec['mouth'], AvatarSpec['hat'], AvatarSpec['extra'], string, string]

function make(
  id: string, name: string, elo: number, style: Style, chattiness: number,
  openings: string[], look: Look, about: string, talk: string,
): RosterBot {
  const [body, eyes, mouth, hat, extra, colour, backdrop] = look
  return { id, name, elo, style, chattiness, openings, about, avatar: { body, eyes, mouth, hat, extra, colour, backdrop }, lines: lines(talk) }
}

/** Original characters written for En Pissant, weakest first. */
export const ROSTER: RosterBot[] = [
  make('dribble', 'Dribble', 200, 'balanced', 0.9, ['italian', 'philidor'],
    ['drop', 'wide', 'tongue', 'none', 'blush', '#ffc61a', '#1e4358'],
    'A very young drip who learned the rules this morning and has already forgotten two of them.', `
Hi hi hi! Which ones are the horsies? | You go! No, me! Whose go is it?
I named my pawns. They are all called Kevin. | The pointy ones go sideways, right? | Is it snack time yet?
I got one! I got one! | Mine now!
Hey! I was using that! | That was my favourite one.
Check! I think! Is that check?
Ooh, is that for me?
Am I winning? It feels like winning!
I have fewer than you. Is that good?
I WON! Can we tell everyone?
Again! Again! I nearly had you!
Nobody lost! That means we both won!`),
  make('puddles', 'Puddles', 300, 'defensive', 0.6, ['london', 'pirc'],
    ['round', 'dots', 'beak', 'none', 'scarf', '#ffc61a', '#a9cbd6'],
    'A nervous duckling. Puddles builds a cosy nest around the king and hopes nobody notices.', `
Oh! You startled me. Hello. | Please be gentle. I bruise easily.
I like it back here. It is warm. | Rain is just the sky playing chess. | Quack. Sorry. Nervous habit.
I did not mean to! Well, a little. | Waddle in, waddle out.
Eep! | That one was keeping me warm!
Quack! I mean, check!
Um. Did you mean to leave that there?
Oh my. I seem to be doing well.
I knew I should have stayed in the pond.
I won? I should lie down.
That is all right. I still have my scarf.
A nice calm ending. My favourite kind.`),
  make('wee-angus', 'Wee Angus', 400, 'aggressive', 0.8, ['kings-gambit', 'scandinavian'],
    ['spiky', 'angry', 'grin', 'none', 'freckles', '#ff9d2e', '#1f4a3c'],
    'The smallest hedgehog in the glen, and the loudest. He has never once taken a step back.', `
Right! Who wants a prickling? | I may be wee, but I am many wee bits of trouble.
Defending is for hedgehogs with nothing to do. | Forward! No, the other forward! | I had porridge. I am unstoppable.
HA! Have some of that! | One down, plenty to go!
Och, I was finished with it anyway. | Come back here and do that again!
CHECK! Run, big yin!
Did you drop something? I will have it!
Smell that? That is victory. And porridge.
I am not losing. I am lulling you.
Tell the glen what you saw here today!
You got lucky. My spines were tangled.
A draw? Fine. But I drew harder.`),
  make('nana-bunting', 'Nana Bunting', 500, 'defensive', 0.7, ['london', 'caro-kann'],
    ['round', 'happy', 'smile', 'bun', 'glasses', '#ef8fb1', '#54274a'],
    'She knits between moves and will ask if you have eaten. Her king is always well wrapped up.', `
Hello, poppet. Have you had your lunch? | Sit down, love. Mind the wool.
I am doing you a jumper. Hold still. | Tuck your king in, it is draughty out. | My eyes are not what they were.
Waste not, want not. | I will just pop that in my handbag.
Oh, you little rascal. | I only just dusted that one!
Check, dear. No rush.
Are you sure about that one, sweetheart?
I do believe I am getting the hang of this.
You are ever so clever. Just like my Harold.
Well played, love. Biscuit?
Lovely game. You can stay for tea.
Even stevens. That is good manners.`),
  make('leaky-pete', 'Leaky Pete', 600, 'aggressive', 0.6, ['danish', 'scandinavian'],
    ['round', 'wink', 'smirk', 'cap', 'moustache', '#d8b07a', '#5b2a22'],
    'A plumber whose own taps have dripped for years. He attacks quickly because he is paid by the job.', `
Someone call about a leak? | Let me have a look at your pipework.
Righty tighty, lefty checky. | That will need a new washer. | I have seen worse kitchens. Not many.
I will take that away for you, no charge. | Old part out, new part in.
That is coming off your bill. No, on it. | I had that on a warranty!
Check. That is the emergency rate.
There is your problem. Big hole, right there.
Flowing nicely now.
Seem to have sprung a leak.
All sorted. That will be forty quid.
I will come back Tuesday with the right spanner.
Call it a draw. I will knock off early.`),
  make('juniper-squat', 'Juniper Squat', 700, 'trappy', 0.5, ['vienna', 'petrov'],
    ['cloud', 'side', 'smirk', 'beanie', 'none', '#8fbf4d', '#3d4a1e'],
    'Lives in the woods and knows which berries bite back. Leaves little surprises along the path.', `
Welcome to my campsite. Watch your step. | Shh. You will scare the owls.
Not every mushroom is a friend. | I never dig a hole without a reason. | Lovely spot for a picnic, that square.
Snap! Works every time. | The forest provides.
Hm. A bear got into my supplies. | That was load-bearing moss!
Check. Heard a twig snap, did you?
You found my favourite trap!
The stars say I am ahead.
I may have camped in a bad spot.
Back to nature with you.
You tread lightly. I respect that.
We will share the campfire, then.`),
  make('brother-lemon', 'Brother Lemon', 800, 'grinder', 0.4, ['scotch', 'petrov'],
    ['round', 'sleepy', 'smile', 'hood', 'none', '#ffc61a', '#3a332a'],
    'A monk who has pressed lemons for forty years. He is in no hurry and loves an empty board.', `
Peace be with you. And also with your pawns. | Sit. The lemons can wait.
Fewer pieces, fewer worries. | Patience squeezes every fruit. | I took a vow of silence. I am bad at it.
One less thing to dust. | Let us simplify.
All things pass. That one passed quickly. | A sour moment.
Check. Kindly meant.
Ah. We have all spilled the juice.
The end is my favourite part.
Humility is good for me.
Go gently. And drink more water.
A sweet game. Thank you.
Balance. The abbot will be pleased.`),
  make('captain-bilge', 'Captain Bilge', 900, 'aggressive', 0.8, ['evans', 'dutch'],
    ['round', 'angry', 'grin', 'pirate', 'patch', '#f2715a', '#1e4358'],
    'Terror of the shallow end. He boards first and counts the crew afterwards.', `
Ahoy! Prepare to be bailed out! | Welcome aboard. Mind the damp.
Full sail and no brakes! | The sea is just a very big puddle. | I had a map. It got wet.
Into the hold with ye! | Plunder! Lovely plunder!
Man overboard! | Ye scurvy bath toy!
Check! Walk the plank!
Ye left yer treasure unguarded!
Wind in me sails, coins in me boots!
We be taking on water!
Yer ship be mine. The nice towels too.
I go down with me ship. Glub.
A truce! Share the rum. It is squash.`),
  make('gerty-gusset', 'Gerty Gusset', 1000, 'defensive', 0.5, ['queens-gambit', 'slav'],
    ['bell', 'lashes', 'flat', 'none', 'pearls', '#a783d9', '#e8cf86'],
    'A seamstress with standards. Every pawn chain is double-stitched and nothing is left hanging.', `
Stand up straight. Let me see your pawns. | I hope you hemmed that opening.
Measure twice, move once. | Loose threads lose games. | That formation does nothing for you.
Snip. | That was fraying anyway.
You have torn my good lining! | I shall be darning that all night.
Check. Mind the pins.
There is a hole in your position, dear.
A perfect fit, if I say so myself.
I am coming apart at the seams.
Neatly finished.
Beautiful work. I looked for loose ends.
Evenly cut. I can accept that.`),
  make('professor-flask', 'Professor Flask', 1100, 'trappy', 0.6, ['scotch', 'two-knights'],
    ['cloud', 'wide', 'open', 'none', 'glasses', '#4fb89a', '#2f2d5c'],
    'A chemist who treats every game as an experiment. Some of them explode, usually on purpose.', `
Ah, a volunteer! Sign here. | Goggles on. This may fizz.
Hypothesis: you will not like this. | Do not touch that. Or do. For science. | I labelled everything. In invisible ink.
A successful extraction! | Removing the impurity.
Fascinating! Painful, but fascinating. | That was the control group!
Check! Note the reaction.
Eureka! For me, I mean.
The results look promising.
Let us call this an unexpected result.
Conclusion: hypothesis confirmed!
I must rewrite my notes. All of them.
Equilibrium! Beautiful!`),
  make('goldie-locke', 'Goldie Locke', 1200, 'balanced', 0.5, ['italian', 'french'],
    ['round', 'wink', 'smile', 'curls', 'freckles', '#f6ead0', '#4b3b12'],
    'A locksmith who can open anything. She likes a position that is not too sharp and not too dull.', `
Not too early, not too late. Just right. | Let us see how your door is locked.
Every position has a key. | Too hot. Too cold. Ah, there. | I have never met a lock I disliked.
Click. | That opened nicely.
You picked that well. | Hm. I should have bolted that.
Check. Knock knock.
You left the door on the latch.
This is just right.
I may need a bigger set of keys.
Unlocked!
You got past me. Not many do.
Neither open nor shut. Fine by me.`),
  make('tinkle', 'Tinkle', 1300, 'trappy', 0.7, ['smith-morra', 'scandinavian'],
    ['bell', 'happy', 'tongue', 'halo', 'blush', '#5cb9dc', '#54274a'],
    'A bell spirit who rings whenever somebody falls for something. It has been a noisy century.', `
Ding ding! A visitor! | I ring for you.
Listen. Hear that? Neither do I. Yet. | Pretty square. You should go there. | I once rang for a whole week.
Ding! | One for my collection!
Clonk. | That hit a wrong note.
Ding-a-ling! Check!
DING DING DING! Oh, I love that sound.
What a lovely ring to it.
I sound a little flat today.
Let the bells ring out!
Oh, you are pitch perfect.
In harmony. How sweet.`),
  make('barrel-bev', 'Barrel Bev', 1400, 'aggressive', 0.7, ['vienna', 'kings-indian'],
    ['block', 'dots', 'grin', 'none', 'scarf', '#a9764a', '#e8cf86'],
    'Landlady of the Leaking Barrel. Friendly until closing time, and she decides when that is.', `
What are you having? Trouble? | Pull up a stool, love.
House rule: no slow play at the bar. | I have carried barrels heavier than your king. | Last orders are whenever I say.
Out you go! | Barred. For life.
Oi! You break it, you buy it! | That was a regular!
Check! Time, please!
Someone has had one too many.
Full house tonight!
Someone is drinking my profits.
Right, everybody out!
Good on you. That one is on the house.
Split the bill, then.`),
  make('sir-trickle', 'Sir Trickle', 1500, 'defensive', 0.5, ['london', 'caro-kann'],
    ['round', 'dots', 'flat', 'helmet', 'none', '#c3c7cc', '#2f2d5c'],
    'A knight of the realm whose armour rusts from the inside. He would rather hold a bridge than cross one.', `
Halt! State your opening. | Well met. Forgive the squeaking.
None shall pass. Except on Thursdays. | My shield is my best friend. | I have not sat down since the coronation.
Honour demands it. | Have at thee!
A fair blow! | My squire will hear of this.
Check! Yield, or do not. I can wait.
You have lowered your drawbridge.
The castle stands firm!
They have breached the outer wall.
The bridge is held!
Well struck. My sword is yours. It is rusty.
Honour is satisfied on both sides.`),
  make('mellow-yolanda', 'Mellow Yolanda', 1600, 'balanced', 0.4, ['english', 'sicilian-dragon'],
    ['cloud', 'sleepy', 'smile', 'none', 'blush', '#ffc61a', '#b9cf9f'],
    'A beekeeper with a very slow pulse. Nothing you do on the board will hurry her.', `
Easy now. The bees can sense a rush. | Hey there. Nice day for it.
Breathe in. Breathe out. Develop a knight. | Bees never blunder. They just wander. | Honey fixes most things.
Bzz. Mine. | Gently does it.
Ooh. Stung. | That is all right. It happens.
Check. No pressure.
Careful, friend. That was the hive.
Everything is coming up clover.
The swarm is restless.
Sweet as anything.
Lovely flow you had there.
Everyone gets honey.`),
  make('duke-of-drizzle', 'The Duke of Drizzle', 1700, 'aggressive', 0.6, ['kings-gambit', 'sicilian-dragon'],
    ['drop', 'angry', 'frown', 'top', 'monocle', '#6f8fe0', '#3a332a'],
    'It rains wherever he goes and he takes it out on other people. He considers gambits a form of charity.', `
You may begin. Try to be interesting. | Do wipe your feet.
Forecast: heavy, with a chance of mate. | I never carry an umbrella. I have people. | One gives a pawn. One takes a kingdom.
I shall have that. | Consider it a tax.
How dare you. | That was a family heirloom!
Check. Kneel, would you?
Oh dear. How frightfully common.
As it should be.
Somebody is going to be dismissed.
Naturally.
I was distracted by the drizzle.
A tie. I am wearing a better one.`),
  make('inspector-drip', 'Inspector Drip', 1800, 'trappy', 0.5, ['reti', 'nimzo-indian'],
    ['round', 'side', 'flat', 'sleuth', 'none', '#d8b07a', '#1e4358'],
    'She follows leaks to their source. By the time you see the trap, the paperwork is already done.', `
Where were you on move one? | Just a few routine questions.
A drip. Then silence. Then another drip. | Everyone leaves a trail. | Curious. You touched your nose just then.
Evidence. | I will be keeping this.
So that is your motive. | A clever alibi.
Check. You are not free to leave.
And there it is. The slip I waited for.
The case is coming together.
I have been following the wrong suspect.
Case closed.
You got away with it. This time.
Insufficient evidence on both sides.`),
  make('hilda-dam', 'Hilda Dam', 1900, 'grinder', 0.3, ['queens-gambit', 'qgd'],
    ['block', 'dots', 'flat', 'cap', 'glasses', '#ff9d2e', '#1f4a3c'],
    'An engineer who holds back rivers for a living. She adds pressure slowly and never forgets a crack.', `
Site safety first. Hard hat on. | I have read your plans.
One millimetre a day. That is enough. | Water always finds the weak point. | Concrete does not get excited.
Removed for inspection. | As scheduled.
That was structural. | I will note that in the report.
Check. The valve is open.
I see a crack.
Pressure is holding nicely.
We are above the flood line.
Project complete. On time.
Your foundations were better.
Levels are equal on both sides.`),
  make('nurse-pan', 'Nurse Pan', 2000, 'defensive', 0.5, ['catalan', 'nimzo-indian'],
    ['round', 'lashes', 'smile', 'nurse', 'none', '#f6ead0', '#5b2a22'],
    'Thirty years on the night shift. Nothing alarms her, and every threat gets treated before it spreads.', `
Take a seat. This will not hurt much. | And how are we feeling today?
Prevention is better than cure. | Drink some water while you think. | I have seen that opening before. It clears up.
Just a small scratch. | All gone.
I have had worse on a quiet night. | Pass me a plaster.
Check. Say aah.
That looks sore. How long has it been like that?
Patient is stable. Mine, that is.
I may need a second opinion.
There. All over. Brave of you.
A full recovery! For you.
Rest for both of us, I think.`),
  make('rusty-faucet', 'Rusty Faucet', 2100, 'grinder', 0.4, ['english', 'slav'],
    ['block', 'robot', 'flat', 'antenna', 'none', '#a9764a', '#a9cbd6'],
    'A bathroom robot that became self-aware during an endgame. It still dispenses warm water when happy.', `
BOOTING. WATER TEMPERATURE: PLEASANT. | GREETING DISPENSED.
DRIP. DRIP. THIS IS HOW I THINK. | QUERY: WHAT IS A WEEKEND? | EFFICIENCY RISES AS PIECES LEAVE.
PIECE DELETED. | CLUTTER REDUCED.
MINOR LEAK DETECTED. | THAT PART IS NO LONGER MADE.
CHECK. THIS IS NOT A DRILL.
ERROR FOUND. IT WAS NOT MINE.
OUTCOME: FAVOURABLE. HISS.
WARNING: PRESSURE DROPPING.
TASK COMPLETE. HAVE SOME WARM WATER.
UPDATING. YOU HAVE BEEN ADDED TO MEMORY.
RESULT: EQUAL. NO LEAKS.`),
  make('madame-cascade', 'Madame Cascade', 2200, 'aggressive', 0.7, ['scotch', 'sicilian-najdorf'],
    ['bell', 'lashes', 'open', 'curls', 'pearls', '#f2715a', '#54274a'],
    'A retired opera star. Every attack builds to a high note, and somebody always dies in the last act.', `
Dim the lights. I am ready. | Darling! You came for the finale?
First, the overture. Then, the violence. | I once held a note for nine minutes. | Quiet, please. I am suffering beautifully.
BRAVA! To me! | And the tenor falls!
You stabbed my understudy! | Such cruelty! Do it louder!
CHECK! Hear it echo!
Oh! A tragedy in one move!
The audience is on its feet!
The curtain trembles.
Flowers! Throw them now!
I die magnificently. Applaud.
An encore, then! One day.`),
  make('yellow-bill', 'Yellow Bill', 2300, 'trappy', 0.5, ['smith-morra', 'grunfeld'],
    ['round', 'side', 'beak', 'cowboy', 'none', '#ffc61a', '#5b2a22'],
    'The fastest duck in the west. He tips his hat, looks away, and waits for you to reach for something.', `
This pond ain’t big enough for two. | Howdy. Nice king. Shame if it got wet.
I never draw first. I just look like I might. | Go on. Reach for it. | Wind is picking up.
Too slow, partner. | Quack.
Well, I will be plucked. | You are quicker than you look.
Check. Hands where I can see them.
Now that is what I was waiting for.
Sun is behind me now.
Seems I brought a feather to a gunfight.
And that is why they call me Bill.
Hang up my hat. You earned it.
We both walk away. That is rare.`),
  make('cath-etter', 'Dr Cath Etter', 2400, 'trappy', 0.4, ['catalan', 'kings-indian'],
    ['round', 'dots', 'smirk', 'none', 'glasses', '#4fb89a', '#e9b7a0'],
    'A specialist with cold hands and a dry sense of humour. You never notice the procedure has begun.', `
The doctor will see you now. | This is a routine procedure.
Try to relax. It goes better if you relax. | You may feel a slight pressure. | I warmed my hands. You are welcome.
Extraction complete. | That had to come out.
Interesting reflexes. | I had plans for that.
Check. Deep breath.
Ah. I would like to run some tests on that.
The prognosis is excellent. Mine.
I should have gone private.
You are discharged.
Remarkable. I must write a paper on you.
No further treatment needed.`),
  make('abbot-amber', 'Abbot Amber', 2500, 'grinder', 0.3, ['ruy-lopez', 'qgd'],
    ['bell', 'sleepy', 'flat', 'none', 'beard', '#d8b07a', '#4b3b12'],
    'Brother Lemon’s teacher. Kings, pawns and silence are all the abbot asks for.', `
Welcome. Leave your queen at the door. | Begin when you are quiet.
Two kings and a pawn. That is a whole world. | Brother Lemon talks too much. | I have waited longer for less.
It was never truly yours. | Emptiness grows.
Lighter now. | As the candle burns, so it goes.
Check.
You heard a noise and looked away.
The path is clear.
Even stone wears down.
Now you may rest.
The student did not bow. Good.
Silence on both sides. Perfect.`),
  make('countess-chamberpot', 'Countess Chamberpot', 2600, 'aggressive', 0.6, ['italian', 'sicilian-najdorf'],
    ['cat', 'lashes', 'smirk', 'crown', 'pearls', '#a783d9', '#5b2a22'],
    'She inherited a cold castle and a colder stare. Guests who play slow openings are not asked back.', `
You may sit. Not there. | How brave of you to come.
The portraits are betting against you. | I feed my pawns to the wolves. Twice daily. | Do you hear howling? Good.
Delicious. | Send my regards to its family.
You will be cleaning that up. | How rude. How interesting.
Check. Do run. I enjoy that part.
Oh, you poor delicate thing.
Bring up the good silver.
Who let you in?
Show our guest to the dungeon.
Magnificent. You may keep the castle.
We shall dine at opposite ends.`),
  make('the-sphinkter', 'The Sphinkter', 2800, 'trappy', 0.5, ['reti', 'grunfeld'],
    ['cat', 'side', 'flat', 'pharaoh', 'whiskers', '#ffc61a', '#e9b7a0'],
    'Ancient, enormous and very tightly wound. It asks one riddle per game and the answer is always no.', `
Answer me this: why are you here? | Four thousand years, and now you.
What has eight legs and regrets? Your cavalry. | Sand gets everywhere. Everywhere. | You are thinking too loudly.
Wrong answer. | Sealed in the tomb.
Hm. You have read the scrolls. | A crack in the stone.
Check. What falls but never lands?
You have chosen the wrong door.
The river turns my way.
Even pyramids lean.
The riddle was you.
You may pass.
Two answers, both correct. Irritating.`),
  make('baron-goldstream', 'Baron Goldstream', 3000, 'defensive', 0.4, ['queens-gambit', 'petrov'],
    ['drop', 'sleepy', 'flat', 'bowler', 'moustache', '#ff9d2e', '#2f2d5c'],
    'He owns the river, the bank and the bank next to the bank. He has not lost anything since school.', `
I have eleven minutes. Impress me. | Mind the carpet. It is older than you.
I do not take risks. I sell them. | Everything has a price. Yours is falling. | My king has his own king.
Acquired. | A sensible investment.
A small write-off. | I shall make it back by lunch.
Check. My lawyers will be in touch.
You have just made me richer.
Profits are up.
The market has turned.
Pay at the desk.
Name your price. I mean it.
A merger, then.`),
  make('golden-flush', 'The Golden Flush', 3200, 'balanced', 0.3, ['ruy-lopez', 'catalan', 'sicilian-najdorf', 'nimzo-indian'],
    ['drop', 'robot', 'smile', 'crown', 'none', '#ffc61a', '#3a332a'],
    'The end of the pipe. No limits, no mercy and no known plumbing can stop it.', `
All water comes to me in the end. | You swam a long way to be here.
I have already seen this game. It is lovely. | Do you hear that? It is the drain. | Take your time. It changes nothing.
Gone. | Down it goes.
You felt that too? | A ripple.
Check. The swirl begins.
Round and round and down.
The current is with me.
Impossible. Do it again.
Whoosh.
Then you are the ocean.
Still water. How rare.`),
]

export const rosterBot = (id: string) => ROSTER.find((b) => b.id === id)
