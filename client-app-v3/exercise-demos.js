// Exact movement aliases only: never substitute equipment or exercise variants.
const rpTechniqueDemos = [
 {id:"physitrack-calf-standing",seconds:11,name:"Standing calf stretch",aliases:["standing calf stretch"],source:"Physitrack",sourceUrl:"https://us.physitrack.com/home-exercise-video/standing-calf-stretch---version-2",group:"Mobility",cues:[]},
 {id:"physitrack-incline",seconds:38,name:"Incline push-up",aliases:["incline push-up","incline push-ups","incline push ups","push-ups incline","table push up"],source:"Physitrack",sourceUrl:"https://us.physitrack.com/home-exercise-video/table-push-up",group:"Chest",cues:[]},
 {id:'UCXxvVItLoM',seconds:18,name:'Seated cable row',aliases:['seated cable row'],cues:['Sit tall with feet supported and knees slightly bent.','Pull the handle towards your lower ribs, without rocking back.','Return slowly, letting your arms reach forward.']},
 {id:'HzIiNhHhhtA',seconds:13,name:'Seated dumbbell shoulder press',aliases:['seated dumbbell shoulder press','seated db shoulder press','seated dumbbell shoulder press (light)'],cues:['Sit against the backrest with feet planted.','Press the dumbbells overhead without arching your back.','Lower under control through your comfortable range.']},
 {id:'EUIri47Epcg',seconds:15,name:'Normal-grip lat pulldown',aliases:['lat pulldown','normal grip pulldown'],cues:['Secure your thighs under the pad and keep your torso steady.','Pull your elbows down, bringing the bar towards your upper chest.','Return slowly; avoid swinging or pulling behind your head.']},
 {id:'5CECBjd7HLQ',seconds:12,name:'Incline dumbbell press',aliases:['incline dumbbell press','incline dumbbell bench press','incline db press'],cues:['Set the bench to a moderate incline and plant both feet.','Lower the dumbbells under control beside your chest.','Press up with wrists stacked over your forearms.']},
 {"id":"m0FOpMEgero","seconds":11,"name":"Leg extension","group":"Legs","aliases":["leg extension"],"cues":["Adjust the setup to your body and plant your feet securely.","Use your prescribed range with a steady, controlled movement.","Return slowly; keep the same technique across every repetition."]},
 {"id":"yZmx_Ac3880","seconds":11,"name":"Leg press","group":"Legs","aliases":["leg press","double-leg leg press"],"cues":["Adjust the setup to your body and plant your feet securely.","Use your prescribed range with a steady, controlled movement.","Return slowly; keep the same technique across every repetition."]},
 {"id":"rYgNArpwE7E","seconds":14,"name":"Hack squat machine","group":"Legs","aliases":["hack squat machine","hack squat"],"cues":["Adjust the setup to your body and plant your feet securely.","Use your prescribed range with a steady, controlled movement.","Return slowly; keep the same technique across every repetition."]},
 {"id":"i7J5h7BJ07g","seconds":10,"name":"High-bar squat","group":"Legs","aliases":["high bar squat","high-bar squat"],"cues":["Adjust the setup to your body and plant your feet securely.","Use your prescribed range with a steady, controlled movement.","Return slowly; keep the same technique across every repetition."]},
 {"id":"HHxNbhP16UE","seconds":9,"name":"Front squat","group":"Legs","aliases":["front squat"],"cues":["Adjust the setup to your body and plant your feet securely.","Use your prescribed range with a steady, controlled movement.","Return slowly; keep the same technique across every repetition."]},
 {"id":"L__-j2v_LPM","seconds":11,"name":"Belt squat","group":"Legs","aliases":["belt squat"],"cues":["Adjust the setup to your body and plant your feet securely.","Use your prescribed range with a steady, controlled movement.","Return slowly; keep the same technique across every repetition."]},
 {"id":"Orxowest56U","seconds":11,"name":"Seated leg curl","group":"Legs","aliases":["seated leg curl","seated hamstring curl"],"cues":["Adjust the setup to your body and plant your feet securely.","Use your prescribed range with a steady, controlled movement.","Return slowly; keep the same technique across every repetition."]},
 {"id":"n5WDXD_mpVY","seconds":13,"name":"Lying leg curl","group":"Legs","aliases":["lying leg curl"],"cues":["Adjust the setup to your body and plant your feet securely.","Use your prescribed range with a steady, controlled movement.","Return slowly; keep the same technique across every repetition."]},
 {"id":"5_ejbGfdAQE","seconds":12,"name":"45-degree back raise","group":"Legs","aliases":["45 degree back raise","45-degree back raise"],"cues":["Adjust the setup to your body and plant your feet securely.","Use your prescribed range with a steady, controlled movement.","Return slowly; keep the same technique across every repetition."]},
 {"id":"YQ2s_Y7g5Qk","seconds":10,"name":"Flat dumbbell bench press","group":"Chest","aliases":["flat dumbbell bench press","db flat press","db bench press","dumbbell bench press"],"cues":["Set the bench or seat and keep your body supported.","Lower under control through the range agreed with your coach.","Press or bring your arms together without bouncing or swinging."]},
 {"id":"NwzUje3z0qY","seconds":11,"name":"Machine chest press","group":"Chest","aliases":["machine chest press","seated machine chest press"],"cues":["Set the bench or seat and keep your body supported.","Lower under control through the range agreed with your coach.","Press or bring your arms together without bouncing or swinging."]},
 {"id":"8urE8Z8AMQ4","seconds":13,"name":"Smith machine incline press","group":"Chest","aliases":["smith machine incline press"],"cues":["Set the bench or seat and keep your body supported.","Lower under control through the range agreed with your coach.","Press or bring your arms together without bouncing or swinging."]},
 {"id":"O5viuEPDXKY","seconds":11,"name":"Smith machine bench press","group":"Chest","aliases":["smith machine bench press"],"cues":["Set the bench or seat and keep your body supported.","Lower under control through the range agreed with your coach.","Press or bring your arms together without bouncing or swinging."]},
 {"id":"JFm8KbhjibM","seconds":17,"name":"Flat dumbbell fly","group":"Chest","aliases":["flat dumbbell fly","flat dumbbell flye"],"cues":["Set the bench or seat and keep your body supported.","Lower under control through the range agreed with your coach.","Press or bring your arms together without bouncing or swinging."]},
 {"id":"FDay9wFe5uE","seconds":16,"name":"Machine fly","group":"Chest","aliases":["machine fly","machine flye"],"cues":["Set the bench or seat and keep your body supported.","Lower under control through the range agreed with your coach.","Press or bring your arms together without bouncing or swinging."]},
 {"id":"O-OBCfyh9Fw","seconds":12,"name":"Pec deck fly","group":"Chest","aliases":["pec deck fly","pec deck flye"],"cues":["Set the bench or seat and keep your body supported.","Lower under control through the range agreed with your coach.","Press or bring your arms together without bouncing or swinging."]},
 {"id":"mm6_WcoCVTA","seconds":10,"name":"Push-up","group":"Chest","aliases":["push-up","push-ups","pushup","pushups","push up","push ups"],"cues":["Set the bench or seat and keep your body supported.","Lower under control through the range agreed with your coach.","Press or bring your arms together without bouncing or swinging."]},
 {"id":"DMo3HJoawrU","seconds":13,"name":"Single-arm dumbbell row","group":"Back","aliases":["single arm dumbbell row","single-arm dumbbell row","1-arm db row"],"cues":["Secure your position and use the grip shown for this movement.","Pull with controlled elbows while keeping your torso steady.","Return slowly without jerking or using momentum."]},
 {"id":"_FrrYQxA6kc","seconds":14,"name":"Machine chest-supported row","group":"Back","aliases":["chest supported row machine","machine chest supported row"],"cues":["Secure your position and use the grip shown for this movement.","Pull with controlled elbows while keeping your torso steady.","Return slowly without jerking or using momentum."]},
 {"id":"tZUYS7X50so","seconds":17,"name":"Incline dumbbell row","group":"Back","aliases":["incline dumbbell row"],"cues":["Secure your position and use the grip shown for this movement.","Pull with controlled elbows while keeping your torso steady.","Return slowly without jerking or using momentum."]},
 {"id":"yPis7nlbqdY","seconds":15,"name":"Chest-supported T-bar row","group":"Back","aliases":["chest-supported t-bar row","chest supported t-bar row"],"cues":["Secure your position and use the grip shown for this movement.","Pull with controlled elbows while keeping your torso steady.","Return slowly without jerking or using momentum."]},
 {"id":"--utaPT7XYQ","seconds":13,"name":"Neutral-grip lat pulldown","group":"Back","aliases":["neutral-grip lat pulldown","neutral grip lat pulldown","parallel pulldown"],"cues":["Secure your position and use the grip shown for this movement.","Pull with controlled elbows while keeping your torso steady.","Return slowly without jerking or using momentum."]},
 {"id":"GRHLNfmr_oI","seconds":14,"name":"Narrow-grip lat pulldown","group":"Back","aliases":["close-grip lat pulldown","close grip lat pulldown","narrow grip pulldown"],"cues":["Secure your position and use the grip shown for this movement.","Pull with controlled elbows while keeping your torso steady.","Return slowly without jerking or using momentum."]},
 {"id":"iWpoegdfgtc","seconds":10,"name":"Normal-grip pull-up","group":"Back","aliases":["normal grip pullup","pull-ups","pull ups"],"cues":["Secure your position and use the grip shown for this movement.","Pull with controlled elbows while keeping your torso steady.","Return slowly without jerking or using momentum."]},
 {"id":"G9uNaXGTJ4w","seconds":12,"name":"Straight-arm pulldown","group":"Back","aliases":["straight arm pulldown","straight-arm pulldown"],"cues":["Secure your position and use the grip shown for this movement.","Pull with controlled elbows while keeping your torso steady.","Return slowly without jerking or using momentum."]},
 {"id":"OuG1smZTsQQ","seconds":11,"name":"Dumbbell lateral raise","group":"Shoulders","aliases":["dumbbell lateral raise","db lateral raise","lateral raises"],"cues":["Choose a controllable load and keep your torso steady.","Lift through the comfortable range prescribed by your coach.","Lower slowly without swinging or shrugging to move the load."]},
 {"id":"qr3ziolhjvQ","seconds":10,"name":"Cable face pull","group":"Shoulders","aliases":["cable face pull","face pull"],"cues":["Choose a controllable load and keep your torso steady.","Lift through the comfortable range prescribed by your coach.","Lower slowly without swinging or shrugging to move the load."]},
 {"id":"0o07iGKUarI","seconds":12,"name":"Machine lateral raise","group":"Shoulders","aliases":["machine lateral raise"],"cues":["Choose a controllable load and keep your torso steady.","Lift through the comfortable range prescribed by your coach.","Lower slowly without swinging or shrugging to move the load."]},
 {"id":"XOEL4MgekYE","seconds":13,"name":"Dumbbell hammer curl","group":"Arms","aliases":["dumbbell hammer curl","db hammer curl"],"cues":["Keep your upper arms steady and use the demonstrated grip.","Move at the elbow without swinging your torso.","Return slowly through the prescribed comfortable range."]},
 {"id":"aTYlqC_JacQ","seconds":16,"name":"Incline dumbbell curl","group":"Arms","aliases":["incline dumbbell curl","incline db curl"],"cues":["Keep your upper arms steady and use the demonstrated grip.","Move at the elbow without swinging your torso.","Return slowly through the prescribed comfortable range."]},
 {"id":"Ja6ZlIDONac","seconds":16,"name":"Machine preacher curl","group":"Arms","aliases":["machine preacher curl","preacher curl machine"],"cues":["Keep your upper arms steady and use the demonstrated grip.","Move at the elbow without swinging your torso.","Return slowly through the prescribed comfortable range."]},
 {"id":"6Fzep104f0s","seconds":12,"name":"Cable triceps pushdown","group":"Arms","aliases":["cable triceps pushdown","cable triceps pressdown","cable tricep pushdown"],"cues":["Keep your upper arms steady and use the demonstrated grip.","Move at the elbow without swinging your torso.","Return slowly through the prescribed comfortable range."]},
 {"id":"-xa-6cQaZKY","seconds":12,"name":"Rope triceps pushdown","group":"Arms","aliases":["rope triceps pushdown","tricep rope pushdown"],"cues":["Keep your upper arms steady and use the demonstrated grip.","Move at the elbow without swinging your torso.","Return slowly through the prescribed comfortable range."]},
 {"id":"1u18yJELsh0","seconds":12,"name":"Cable overhead triceps extension","group":"Arms","aliases":["cable overhead triceps extension"],"cues":["Keep your upper arms steady and use the demonstrated grip.","Move at the elbow without swinging your torso.","Return slowly through the prescribed comfortable range."]},
 {"id":"KxEYX_cuesM","seconds":13,"name":"Leg-press calf raise","group":"Calves","aliases":["leg press calf extension", "leg press calves","leg-press calf raise"],"cues":["Place the balls of your feet securely on the platform.","Raise and lower your heels with control through the agreed range.","Pause briefly rather than bouncing through the repetitions."]},
 {"id":"N3awlEyTY98","seconds":12,"name":"Calf raise machine","group":"Calves","aliases":["calf raise machine"],"cues":["Place the balls of your feet securely on the platform.","Raise and lower your heels with control through the agreed range.","Pause briefly rather than bouncing through the repetitions."]},
 {"id":"__qfDhdByMY","seconds":12,"name":"Stair calf raise","group":"Calves","aliases":["stair calf raise"],"cues":["Place the balls of your feet securely on the platform.","Raise and lower your heels with control through the agreed range.","Pause briefly rather than bouncing through the repetitions."]}
,
{"id": "physitrack-0", "seconds": 15, "name": "Half-kneeling hip flexor stretch", "aliases": ["half-kneeling hip flexor stretch", "half kneeling hip flexor stretch"], "group": "Mobility", "source": "Physitrack", "sourceUrl": "https://na.physitrack.com/home-exercise-video/hip-flexor-stretch-in-half-kneeling", "cues": []},
{"id": "physitrack-1", "seconds": 13, "name": "Side-lying thoracic rotation", "aliases": ["side-lying thoracic rotation", "side lying thoracic rotation"], "group": "Mobility", "source": "Physitrack", "sourceUrl": "https://na.physitrack.com/home-exercise-video/side-lying-thoracic-rotation", "cues": []},
{"id": "physitrack-2", "seconds": 23, "name": "Cat-cow", "aliases": ["cat-cow", "cat cow", "cat/cow"], "group": "Mobility", "source": "Physitrack", "sourceUrl": "https://na.physitrack.com/home-exercise-video/cat-cow", "cues": []},
{"id": "physitrack-3", "seconds": 11, "name": "Seated figure-four stretch", "aliases": ["seated figure-four stretch", "seated figure 4 stretch"], "group": "Mobility", "source": "Physitrack", "sourceUrl": "https://us.physitrack.com/home-exercise-video/seated-gluteus-stretch---figure-4-stretch", "cues": []},
{"id":"physitrack-5","seconds":38,"name":"Wide-stance dumbbell goblet squat","aliases":["wide-stance dumbbell goblet squat","wide stance dumbbell goblet squat"],"group":"Legs","source":"Physitrack","sourceUrl":"https://us.physitrack.com/home-exercise-video/goblet-squat---weights","cues":[]},
{"id": "physitrack-4", "seconds": 24, "name": "Supported 90/90 hip rotations", "aliases": ["supported 90/90 hip rotations", "hip 90-90 rotations with support"], "group": "Mobility", "source": "Physitrack", "sourceUrl": "https://us.physitrack.com/home-exercise-video/hip-90-90-rotations", "cues": []}
,
{"id": "pjAewD4LxXs", "seconds": 37, "name": "Dumbbell split squat", "aliases": ["dumbbell split squat", "db split squat"], "group": "Legs", "cues": ["Set up with secure footing and a controllable load.", "Use the exact movement shown within your prescribed comfortable range.", "Control each repetition without rushing."]},
{"id": "eFWCn5iEbTU", "seconds": 10, "name": "Dumbbell walking lunge", "aliases": ["dumbbell walking lunge", "walking dumbbell lunge", "walking lunges (db)", "walking lunges (dumbbells)"], "group": "Legs", "cues": ["Set up with secure footing and a controllable load.", "Use the exact movement shown within your prescribed comfortable range.", "Control each repetition without rushing."]},
{"id": "EF7jXP17DPE", "seconds": 11, "name": "Barbell hip thrust", "aliases": ["barbell hip thrust"], "group": "Legs", "cues": ["Set up with secure footing and a controllable load.", "Use the exact movement shown within your prescribed comfortable range.", "Control each repetition without rushing."]}
];
rpTechniqueDemos.push(
 {id:'physitrack-supported-reverse-lunge',name:'Supported reverse lunge',aliases:['supported reverse lunge'],source:'Physitrack',sourceUrl:'https://us.physitrack.com/home-exercise-video/alternating-reverse-lunge-with-support',cues:[]},
 {id:'physitrack-supine-dead-bug',name:'Dead bug',aliases:['dead bug'],source:'Physitrack',sourceUrl:'https://us.physitrack.com/home-exercise-video/supine-dead-bugs',cues:[]},
 {id:'physitrack-shoulder-circles',name:'Shoulder circles',aliases:['shoulder circles','gentle shoulder circles'],source:'Physitrack',sourceUrl:'https://us.physitrack.com/home-exercise-video/standing-shoulder-circles',cues:[]},
 {id:'2o9zkR0hMB8',name:'Sit-up',aliases:['sit-up','sit-ups','sit up','sit ups'],source:'Catalyst Athletics',group:'Core',cues:['Begin lying down, with knees bent and feet planted.','Raise your trunk with control; keep your hands from pulling your neck.','Return smoothly and follow your prescribed comfortable range.']},
 {id:'physitrack-bodyweight-squat',name:'Bodyweight squat',aliases:['bodyweight squat','bodyweight squats'],source:'Physitrack',sourceUrl:'https://na.physitrack.com/home-exercise-video/bodyweight-squat',cues:[]},
 {id:'physitrack-bird-dog',name:'Bird dog',aliases:['bird dog'],source:'Physitrack',sourceUrl:'https://us.physitrack.com/home-exercise-video/superman%252c-4-point-kneeling',cues:[]},
 {id:'physitrack-bridge',name:'Glute bridge',aliases:['glute bridge','glute bridges'],source:'Physitrack',sourceUrl:'https://ie.physitrack.com/home-exercise-video/bridge-v2',cues:[]},
 {id:'physitrack-wall-sit',name:'Wall sit',aliases:['wall sit'],source:'Physitrack',sourceUrl:'https://us.physitrack.com/home-exercise-video/isometric-wall-sit',group:'Legs',cues:[]},
 {id:'physitrack-kneeling-push-up',name:'Kneeling push-up',aliases:['kneeling push up','kneeling push ups','kneeling push-up','kneeling push-ups'],source:'Physitrack',sourceUrl:'https://ca.physitrack.com/home-exercise-video/kneeling-push-up---version-2',group:'Chest',cues:[]},
 {id:'physitrack-seated-thoracic',name:'Seated thoracic rotation',aliases:['seated thoracic rotation','seated upper-back rotation'],source:'Physitrack',sourceUrl:'https://uk.physitrack.com/home-exercise-video/thoracic-rotation-stretch-sitting',group:'Mobility',cues:[]},
 {id:'physitrack-front-plank',name:'Front plank',aliases:['front plank','plank'],source:'Physitrack',sourceUrl:'https://au.physitrack.com/home-exercise-video/plank-for-core',group:'Core',cues:[]}
);
// Synonyms only: no equipment, stance or assistance substitutions.
rpTechniqueDemos.find(d=>d.name==='Incline dumbbell curl').aliases.push('seated incline dumbbell curl');
rpTechniqueDemos.find(d=>d.name==='Side-lying thoracic rotation').aliases.push('thoracic spine rotations (open books)');
// Exact source pages verified against the official Muscle & Strength video index (7 Oct 2026).
rpTechniqueDemos.push(...[{"id":"ms-source-0","name":"Barbell Back Squat","aliases":["barbell back squat"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/squat.html","group":"Technique","cues":[]},{"id":"ms-source-1","name":"Band-Assisted Pull-Up","aliases":["band-assisted pull-up"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/band-assisted-pull-up-from-knee","group":"Technique","cues":[]},{"id":"ms-source-2","name":"Banded Clams","aliases":["banded clams"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/side-lying-clam-with-band","group":"Technique","cues":[]},{"id":"ms-source-3","name":"Bench Dip","aliases":["bench dip"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/tricep-bench-dip.html","group":"Technique","cues":[]},{"id":"ms-source-4","name":"Chest Supported Dumbbell Row","aliases":["chest supported dumbbell row"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/chest-supported-dumbbell-row","group":"Technique","cues":[]},{"id":"ms-source-5","name":"Chest-Supported Dumbbell Row","aliases":["chest-supported dumbbell row"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/chest-supported-dumbbell-row","group":"Technique","cues":[]},{"id":"ms-source-6","name":"Dumbbell Bicep Curl","aliases":["dumbbell bicep curl"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/standing-dumbbell-curl.html","group":"Technique","cues":[]},{"id":"ms-source-7","name":"Dumbbell Floor Press","aliases":["dumbbell floor press"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/dumbbell-floor-press.html","group":"Technique","cues":[]},{"id":"ms-source-8","name":"Dumbbell Lateral Raise (Seated)","aliases":["dumbbell lateral raise (seated)"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/seated-dumbbell-lateral-raise.html","group":"Technique","cues":[]},{"id":"ms-source-9","name":"Dumbbell Overhead Triceps Extension","aliases":["dumbbell overhead triceps extension"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/two-arm-dumbbell-extension.html","group":"Technique","cues":[]},{"id":"ms-source-10","name":"Dumbbell Shoulder Press","aliases":["dumbbell shoulder press"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/seated-dumbbell-press.html","group":"Technique","cues":[]},{"id":"ms-source-11","name":"Dumbbell Step-Up","aliases":["dumbbell step-up"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/dumbbell-step-up.html","group":"Technique","cues":[]},{"id":"ms-source-12","name":"Goblet Dumbbell Squat","aliases":["goblet dumbbell squat"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/dumbbell-goblet-squat","group":"Technique","cues":[]},{"id":"ms-source-13","name":"Kettlebell Goblet Squat","aliases":["kettlebell goblet squat"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/kettlebell-goblet-squat","group":"Technique","cues":[]},{"id":"ms-source-14","name":"Kettlebell RDL","aliases":["kettlebell rdl"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/kettlebell-romanian-deadlift","group":"Technique","cues":[]},{"id":"ms-source-15","name":"Kettlebell Reverse Lunge","aliases":["kettlebell reverse lunge"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/kettlebell-reverse-lunge","group":"Technique","cues":[]},{"id":"ms-source-16","name":"One Arm Kettlebell Row","aliases":["one arm kettlebell row"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/bent-over-kettlebell-row","group":"Technique","cues":[]},{"id":"ms-source-17","name":"Seated Dumbbell Bicep Curl","aliases":["seated dumbbell bicep curl"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/seated-dumbbell-curl.html","group":"Technique","cues":[]},{"id":"ms-source-18","name":"Shoulder Press Machine","aliases":["shoulder press machine"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/machine-shoulder-press","group":"Technique","cues":[]},{"id":"ms-source-19","name":"Single-Leg Dumbbell Hip Thrust","aliases":["single-leg dumbbell hip thrust"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/single-leg-hip-thrust-with-dumbbell","group":"Technique","cues":[]},{"id":"ms-source-20","name":"Step Up","aliases":["step up"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/bodyweight-step-up.html","group":"Technique","cues":[]},{"id":"ms-source-21","name":"T-Bar Row","aliases":["t-bar row"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/bent-over-row.html","group":"Technique","cues":[]},{"id":"ms-source-22","name":"Trap Bar Deadlift","aliases":["trap bar deadlift"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/trap-bar-deadlift","group":"Technique","cues":[]}]);
rpTechniqueDemos.push(...[{"id":"verified-0","name":"Seated Resistance Band Row","aliases":["seated resistance band row"],"source":"Physitrack","sourceUrl":"https://uk.physitrack.com/home-exercise-video/seated-exercise-band-row","cues":[]},{"id":"verified-1","name":"Dead Hang","aliases":["dead hang"],"source":"Physitrack","sourceUrl":"https://na.physitrack.com/home-exercise-video/dead-hang","cues":[]},{"id":"verified-2","name":"Single Leg Hamstring Bridge","aliases":["single leg hamstring bridge"],"source":"Physitrack","sourceUrl":"https://us.physitrack.com/home-exercise-video/single-leg-hamstring-bridge-hold-%25e2%2580%2593-long-lever","cues":[]},{"id":"verified-3","name":"Lying Hamstring Stretch (Band or Towel)","aliases":["lying hamstring stretch (band or towel)"],"source":"Physitrack","sourceUrl":"https://us.physitrack.com/home-exercise-video/neucar-19a-hamstring-stretch-lying-down-aarom","cues":[]},{"id":"verified-4","name":"Standing Hamstring Stretch","aliases":["standing hamstring stretch"],"source":"Physitrack","sourceUrl":"https://us.physitrack.com/home-exercise-video/hamstring-stretch-standing","cues":[]},{"id":"verified-5","name":"World\u2019s Greatest Stretch","aliases":["world\u2019s greatest stretch","world's greatest stretch"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/worlds-greatest-stretch","cues":[]},{"id":"verified-6","name":"Drop Squat","aliases":["drop squat"],"source":"[P]rehab","sourceUrl":"https://library.theprehabguys.com/vimeo-video/drop-squat/","cues":[]},{"id":"verified-7","name":"Kettlebell Upright Row","aliases":["kettlebell upright row"],"source":"Original Kettlebell","sourceUrl":"https://www.originalkettlebell.com/en-us/exercise/kettlebell-upright-row","cues":[]},{"id":"verified-8","name":"Cable Hammer Curl","aliases":["cable hammer curl"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/rope-cable-curl.html","cues":[]},{"id":"verified-9","name":"Leg Raises","aliases":["leg raises"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/lying-floor-leg-raise.html","cues":[]},{"id":"verified-10","name":"Single Leg Squat \u00b7 supported option","aliases":["single leg squat"],"source":"Physitrack","sourceUrl":"https://uk.physitrack.com/home-exercise-video/supported-single-leg-squat","cues":[]},{"id":"verified-11","name":"Romanian Deadlift \u00b7 barbell demonstration","aliases":["romanian deadlift"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/romanian-deadlift","cues":[]},{"id":"verified-12","name":"Side Plank","aliases":["side plank"],"source":"Muscle & Strength","sourceUrl":"https://www.muscleandstrength.com/exercises/side-hover.html","cues":[]},{"id":"glute-bridge-hold","name":"Glute Bridge Hold","aliases":["glute bridge hold"],"source":"Physitrack","sourceUrl":"https://ie.physitrack.com/home-exercise-video/bridge-v2","cues":[],"note":"Use the setup shown, then hold for your prescribed duration. Do not add repetitions."},{"id":"A5wkN7XVVWw","name":"Child\u2019s Pose","aliases":["child\u2019s pose","child's pose"],"source":"East Suffolk and North Essex NHS","cues":[]},{"id":"dydznZ_sI_w","name":"Standing Dumbbell Calf Raise","aliases":["standing dumbbell calf raise"],"source":"Fitway","cues":[]}]);
[
 ['Dumbbell hammer curl',['hammer curls']],
 ['Cable triceps pushdown',['tricep cable pushdown','tricep cable pushdowns']],
 ['Half-kneeling hip flexor stretch',['hip flexor stretch','kneeling hip flexor stretch']],
 ['Supported 90/90 hip rotations',['90/90 hip rotations']]
].forEach(([name,aliases])=>rpTechniqueDemos.find(d=>d.name===name).aliases.push(...aliases));
rpTechniqueDemos.push({id:'ms-cable-lateral',name:'Cable lateral raise',aliases:['cable lateral raise'],source:'Muscle & Strength',sourceUrl:'https://www.muscleandstrength.com/exercises/two-arm-cable-lateral-raise.html',group:'Shoulders',cues:[]});
// The coach's exact floor variation; never match standing, hanging or seated raises.
const rpFloorKneeRaise={id:'V95h0UX8UyI',name:'Lying floor knee raises (hands under bum)',aliases:['knee raise','knee raises','lying knee raise','lying knee raises','lying floor knee raise','lying floor knee raises','lying bent knee raise','lying bent knee raises','lying floor knee tuck','lying floor knee tucks','lying floor knee raises (hands under bum)'],source:'Muscle & Strength',referenceUrl:'https://www.muscleandstrength.com/exercises/lying-floor-knee-raise.html',image:'./assets/lying-floor-knee-raise.webp',group:'Core',cues:['Lie flat on your back on the floor, with both hands tucked under your bum for support.','Bring both bent knees toward your chest without sitting up or swinging.','Lower slowly through your comfortable range, keeping your lower back supported.']};
rpTechniqueDemos.unshift(rpFloorKneeRaise);
function rpYoutubePoster(id){return /^[\w-]{11}$/.test(id||'')?'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg':null;}
function rpVisualMarkup(name,src,label='Video preview'){
 if(!src)return '';
 return `<figure class="rp-visual"><img src="${esc(src)}" alt="${esc(name)} — ${esc(label.toLowerCase())}" loading="lazy" decoding="async" referrerpolicy="no-referrer"><figcaption>${esc(label)}</figcaption></figure>`;
}
// Original, movement-specific photo tiles; explicit ID mapping avoids variant substitutions.
const rpPhotoSheets=[
 [
  "physitrack-calf-standing",
  "physitrack-incline",
  "physitrack-0",
  "physitrack-1",
  "physitrack-2",
  "physitrack-3",
  "physitrack-5",
  "physitrack-4"
 ],
 [
  "physitrack-supported-reverse-lunge",
  "physitrack-supine-dead-bug",
  "physitrack-shoulder-circles",
  "physitrack-bodyweight-squat",
  "physitrack-bird-dog",
  "physitrack-bridge",
  "physitrack-wall-sit",
  "physitrack-kneeling-push-up"
 ],
 [
  "physitrack-seated-thoracic",
  "physitrack-front-plank",
  "ms-source-0",
  "ms-source-1",
  "ms-source-2",
  "ms-source-3",
  "ms-source-4",
  "ms-source-6"
 ],
 [
  "ms-source-7",
  "ms-source-8",
  "ms-source-9",
  "ms-source-10",
  "ms-source-11",
  "ms-source-12",
  "ms-source-13",
  "ms-source-14"
 ],
 [
  "ms-source-15",
  "ms-source-16",
  "ms-source-17",
  "ms-source-18",
  "ms-source-19",
  "ms-source-20",
  "ms-source-21",
  "ms-source-22"
 ],
 [
  "verified-0",
  "verified-1",
  "verified-2",
  "verified-3",
  "verified-4",
  "verified-5",
  "verified-6",
  "verified-7"
 ],
 [
  "verified-8",
  "verified-9",
  "verified-10",
  "verified-11",
  "verified-12",
  "glute-bridge-hold",
  "ms-cable-lateral",
  "ms-source-5"
 ]
];
const rpExternalPhotos=Object.fromEntries(rpPhotoSheets.flatMap((ids,sheet)=>ids.map((id,tile)=>[id,{sheet:sheet+1,col:tile%4,row:Math.floor(tile/4)}])));
function rpExternalPhotoMarkup(demo){
 const photo=rpExternalPhotos[demo.id];if(!photo)return '';
 // Replace the initial short-lever illustration with the visually reviewed long-lever pose.
 if(demo.id==='verified-2')return `<figure class="rp-visual" data-exercise-photo="verified-2"><img src="./assets/exercise-long-lever-bridge.webp" alt="${esc(demo.name)} — long-lever illustrative movement reference" loading="lazy" decoding="async"><figcaption>Illustrative exercise reference · watch the movement guide for full technique</figcaption></figure>`;
 return `<figure class="rp-visual rp-atlas" data-exercise-photo="${esc(demo.id)}"><div class="rp-photo-tile" style="--rp-col:${photo.col};--rp-row:${photo.row}"><img src="./assets/exercise-reference-${photo.sheet}.webp" alt="${esc(demo.name)} — illustrative movement reference" loading="lazy" decoding="async"></div><figcaption>Illustrative exercise reference · watch the movement guide for full technique</figcaption></figure>`;
}
const rpExtraPhotoSheets = [["UCXxvVItLoM", "HzIiNhHhhtA", "EUIri47Epcg", "5CECBjd7HLQ", "m0FOpMEgero", "yZmx_Ac3880", "rYgNArpwE7E", "i7J5h7BJ07g"], ["HHxNbhP16UE", "L__-j2v_LPM", "Orxowest56U", "n5WDXD_mpVY", "5_ejbGfdAQE", "YQ2s_Y7g5Qk", "NwzUje3z0qY", "8urE8Z8AMQ4"], ["O5viuEPDXKY", "JFm8KbhjibM", "FDay9wFe5uE", "O-OBCfyh9Fw", "mm6_WcoCVTA", "DMo3HJoawrU", "_FrrYQxA6kc", "tZUYS7X50so"], ["yPis7nlbqdY", "--utaPT7XYQ", "GRHLNfmr_oI", "iWpoegdfgtc", "G9uNaXGTJ4w", "OuG1smZTsQQ", "qr3ziolhjvQ", "0o07iGKUarI"], ["XOEL4MgekYE", "aTYlqC_JacQ", "Ja6ZlIDONac", "6Fzep104f0s", "-xa-6cQaZKY", "1u18yJELsh0", "KxEYX_cuesM", "N3awlEyTY98"], ["__qfDhdByMY", "pjAewD4LxXs", "eFWCn5iEbTU", "EF7jXP17DPE", "2o9zkR0hMB8", "A5wkN7XVVWw", "dydznZ_sI_w", "verified-9"], ["Ankle Taps", "Banded bicep curls", "Bird dog weights in hands", "Bodyweight Reverse Lunge", "Bodyweight Squats double pulse", "Box Sit-to-Stand", "Cable Crunch", "Standing Bodyweight Calf Raise"], ["Diaphragmatic Breathing", "Dumbbell Bulgarian Split Squat", "Dumbbell Romanian Deadlift", "Glute Bridge single leg", "Glute Bridge with weight", "Hands-over-knees crunch", "Hanging Leg Raise", "Hip Abductor Machine"], ["Incline Machine Press", "Lying Down Crunch", "Plank Shoulder Taps", "Pursed-lip Breathing", "Reverse Crunch", "Seated Calf Raise", "Side-lying rib breathing", "Single-Arm Supported Dumbbell Row"], ["Standing dumbbell shoulder press", "Superman Holds", "Weighted reverse lunges", "Stationary Bike", "Easy Run", "Incline Treadmill Walk", "Brisk Walk", "Zumba or Dance Session"], ["Dumbbell farmers carry", "Trap-bar farmers carry", "Elevated forearm plank", "Side plank on knees", "Light dumbbell goblet box squat", "10-minute full-body mobility \u00b7 no talking", "Reverse Lunges", "Banded Clams example"]];
const rpPhotoKey=value=>String(value||'').trim().toLowerCase().replace(/\s+/g,' ');
const rpExtraPhotos=Object.fromEntries(rpExtraPhotoSheets.flatMap((ids,sheet)=>ids.map((id,tile)=>[rpPhotoKey(id),{sheet:sheet+1,col:tile%4,row:Math.floor(tile/4)}])));
const rpPhotoAliases={'weighted glute bridge':'glute bridge with weight','comfortable bike':'stationary bike','bike intervals':'stationary bike','standing calf raises':'standing bodyweight calf raise','calf raises':'standing bodyweight calf raise','mobility routine':'10-minute full-body mobility · no talking','chair dips':'ms-source-3'};
function rpExtraPhotoMarkup(demo){
 const key=rpPhotoKey(demo.id||demo.name),name=rpPhotoKey(demo.name),photo=rpExtraPhotos[key]||rpExtraPhotos[rpPhotoAliases[name]||name];if(!photo)return '';
 const label=/mobility|calf raises|reverse lunges|zumba|dance/i.test(demo.name)?'Example movement reference · follow your assigned video':'Illustrative exercise reference';
 return `<figure class="rp-visual rp-atlas" data-exercise-photo="${esc(demo.id||demo.name)}"><div class="rp-photo-tile" style="--rp-col:${photo.col};--rp-row:${photo.row}"><img src="./assets/exercise-extra-${photo.sheet}.webp" alt="${esc(demo.name)} — ${label}" loading="lazy" decoding="async"></div><figcaption>${label}</figcaption></figure>`;
}
const rpFloorLegRaise=rpTechniqueDemos.find(d=>d.id==='verified-9');
Object.assign(rpFloorLegRaise,{name:'Lying floor leg raises (hands under bum)',aliases:['leg raise','leg raises','lying leg raise','lying leg raises','lying floor leg raise','lying floor leg raises','lying straight leg raise','lying straight leg raises','lying floor leg raises (hands under bum)'],cues:['Lie on your back on the floor with both hands tucked under your bum.','Keep your legs straight or slightly soft at the knees and lift them together.','Lower with control only as far as you can keep your lower back supported.']});
const rpExtraDemoAliases={'chest-supported machine row':'_FrrYQxA6kc','dumbbell goblet squat':'ms-source-12','flat machine chest press':'NwzUje3z0qY','forearm plank':'physitrack-front-plank','chair dips':'ms-source-3','seated db bicep curl':'ms-source-17','seated dumbbell lateral raise':'ms-source-8','seated machine shoulder press':'ms-source-18','standing dumbbell lateral raise':'OuG1smZTsQQ'};
function rpDemoVisual(demo){return rpExtraPhotoMarkup(demo)||rpExternalPhotoMarkup(demo)||rpVisualMarkup(demo.name,demo.image||(!demo.sourceUrl?rpYoutubePoster(demo.id):null),demo.image?'Illustrative exercise reference':'Video preview');}
const rpDemoOptions = [
 {name:'Hack Squat or Leg Press',parts:['Hack squat machine','Leg press']},
 {name:'Seated or Lying Leg Curl',parts:['Seated leg curl','Lying leg curl']},
 {name:'Goblet Squat',parts:['Goblet Dumbbell Squat','Kettlebell Goblet Squat']},
 {name:'Zumba or Brisk Walk',parts:[],photos:['Zumba or Dance Session','Brisk Walk']},
 {name:'Flat Machine Press or Flat Dumbbell Press',parts:['Machine chest press','Flat dumbbell bench press']},
 {name:'Chest Supported Row',parts:['Machine chest-supported row','Chest Supported Dumbbell Row']},
 {name:'Farmers Carry',parts:[],links:[{name:'Dumbbell farmers carry',source:'Muscle & Strength',sourceUrl:'https://www.muscleandstrength.com/exercises/farmers-walk',cues:[]},{name:'Trap-bar farmers carry',source:'Muscle & Strength',sourceUrl:'https://www.muscleandstrength.com/exercises/trap-bar-farmers-carry',cues:[]}]},
 {name:'Pull-Ups or Assisted Pull-Ups',parts:['Normal-grip pull-up','Band-Assisted Pull-Up']},
 {name:'Plank (Elevated if needed)',parts:['Front plank'],links:[{name:'Elevated forearm plank',source:'Physitrack',sourceUrl:'https://ca.physitrack.com/home-exercise-video/elevated-plank-%2528forearms-on-chair%2529',cues:[]}]},
 {name:'Side Plank (Knees if needed)',parts:['Side Plank'],links:[{name:'Side plank on knees',source:'Physitrack',sourceUrl:'https://ca.physitrack.com/home-exercise-video/side-plank-on-knees---version-2',cues:[]}]},
 {name:'Goblet Squat to Box (Bodyweight or Light)',parts:[],links:[{name:'Light dumbbell goblet box squat',source:'Muscle & Strength',sourceUrl:'https://www.muscleandstrength.com/exercises/dumbbell-goblet-box-squat',cues:[]}]}
];
function rpDemoForExercise(exercise){
 const name=String(exercise.name||'').trim().toLowerCase().replace(/\s+/g,' ');
 return rpTechniqueDemos.find(demo=>demo.id===rpExtraDemoAliases[name]||demo.name.toLowerCase()===name||demo.aliases.includes(name))||rpDemoOptions.find(d=>d.name.toLowerCase()===name)||null;
}
function rpDemoMarkup(demo){
 if(demo.parts)return `<section class="rp-demo">${(demo.photos||[]).map(name=>rpExtraPhotoMarkup({name})).join('')}<p class="muted">Use the equipment and variation prescribed by your coach. These are separate technique examples.</p>${[...demo.parts.map(name=>rpTechniqueDemos.find(d=>d.name===name)),...(demo.links||[])].filter(Boolean).map(d=>`<h4>${esc(d.name)}</h4>${rpDemoMarkup(d)}`).join('')}</section>`;

 if(demo.sourceUrl)return `<section class="rp-demo">${rpDemoVisual(demo)}<details><summary><b>${demo===rpFloorKneeRaise?'Watch floor knee raise video':'Technique guide'}</b><small>Open guidance here</small></summary><p>${esc(demo.source)} · source reference; an in-app video has not been added for this movement.</p>${demo.cues.length?`<ol>${demo.cues.map(cue=>`<li>${esc(cue)}</li>`).join('')}</ol>`:''}<p>${esc(demo.note||'Follow your coach’s prescribed range and instructions.')}</p><a class="text-btn" href="${esc(demo.sourceUrl)}" target="_blank" rel="noopener noreferrer">Official source reference ↗</a></details></section>`;
 // Load only after opening: dozens of hidden players must not slow the planner.
 const url='https://www.youtube-nocookie.com/embed/'+demo.id+'?start=0&end=45&rel=0&playsinline=1';
 return `<section class="rp-demo">${rpDemoVisual(demo)}<details class="rp-video"><summary><span class="rp-play" aria-hidden="true">▶</span><span><b>Watch exercise demo</b><small>${esc(demo.source||'Renaissance Periodization')} · ${demo.seconds?demo.seconds+' seconds':'up to 45-second segment'}</small></span></summary><template><iframe src="${url}" title="${esc(demo.name)} — ${esc(demo.source||'Renaissance Periodization')} demonstration" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></template><div class="rp-player-slot"></div><p class="muted">Follow your prescribed range and coach instructions.</p></details><h4>How to do it</h4><ol>${demo.cues.map(cue=>`<li>${esc(cue)}</li>`).join('')}</ol>${demo.referenceUrl?`<a class="text-btn" href="${esc(demo.referenceUrl)}" target="_blank" rel="noopener noreferrer">Official exercise guide ↗</a>`:''}</section>`;
}
// Assigned routines play in full; a ten-minute routine must not become a demo excerpt.
function assignedTrainingVideo(value){
 try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password)return null;
 const host=u.hostname.toLowerCase();let id;
 if(host==='youtu.be')id=u.pathname.slice(1);
 else if(['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(host))id=u.searchParams.get('v')||u.pathname.match(/^\/(?:embed|shorts)\/([\w-]{11})\/?$/)?.[1];
 if(/^[\w-]{11}$/.test(id||''))return 'https://www.youtube-nocookie.com/embed/'+id+'?rel=0&playsinline=1';
 if(['vimeo.com','www.vimeo.com','player.vimeo.com'].includes(host)){id=u.pathname.match(/^\/(?:video\/)?(\d+)\/?$/)?.[1];if(id)return 'https://player.vimeo.com/video/'+id;}
 if(['loom.com','www.loom.com'].includes(host)){id=u.pathname.match(/^\/(?:share|embed)\/([a-f0-9]{32})\/?$/i)?.[1];if(id)return 'https://www.loom.com/embed/'+id;}
 return null;}catch{return null;}
}
function assignedTrainingVideoMarkup(exercise){
 const corrected=rpDemoForExercise(exercise);if(corrected===rpFloorKneeRaise||corrected===rpFloorLegRaise)return rpDemoMarkup(corrected);
 const src=assignedTrainingVideo(exercise.video_url||exercise.bank?.video_url);if(!src)return '';
 const ownImage=exercise.image_url||exercise.bank?.image_url;
 const match=rpDemoForExercise(exercise);
 const id=src.match(/^https:\/\/www\.youtube-nocookie\.com\/embed\/([\w-]{11})/)?.[1];
 // A supplied movement photo takes priority. For a non-YouTube player, use only a matched reference; never invent a thumbnail.
 const visual=ownImage&&typeof safeMediaUrl==='function'&&safeMediaUrl(ownImage)?rpVisualMarkup(exercise.name,ownImage,'Coach-supplied exercise image'):rpExtraPhotoMarkup(exercise)||(match?.parts?rpDemoMarkup(match):match?rpDemoVisual(match):'')||(rpYoutubePoster(id)?rpVisualMarkup(exercise.name,rpYoutubePoster(id)):'');

 return `<section class="rp-demo">${visual}<details class="rp-video"><summary><span class="rp-play" aria-hidden="true">▶</span><span><b>Watch coach-assigned video</b><small>Plays here · full routine</small></span></summary><template><iframe src="${esc(src)}" title="${esc(exercise.name)} — coach-assigned video" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></template><div class="rp-player-slot"></div><p class="muted">Close this panel to stop playback. Follow your prescribed sets, range and coach instructions.</p></details></section>`;
}
const exerciseCardBeforeDemos=exerciseCard;
exerciseCard=function(exercise,loggable=false){
 const demo=rpDemoForExercise(exercise);
 // Render the corrected variation without rewriting stored IDs, sets, reps, or history.
 const corrected=demo===rpFloorKneeRaise||demo===rpFloorLegRaise;
 let display=corrected?{...exercise,name:demo.name,video_url:null,image_url:null,bank:exercise.bank?{...exercise.bank,video_url:null,image_url:null}:exercise.bank,coach_instructions:demo.cues.join(' ')}:exercise;
 let html=exerciseCardBeforeDemos(display,loggable);
 html=html.replace(/<a class="btn ghost small"[^>]*>Watch video<\/a>/,'');
 const assigned=corrected?'':assignedTrainingVideoMarkup(exercise);
 if(assigned)return html.replace(/<a class="btn ghost small"[^>]*>Watch video<\/a>/,'').replace('<div class="prescription-grid">',assigned+'<div class="prescription-grid">');
 if(!demo&&rpExtraPhotoMarkup(exercise)){const href=exercise.video_url||exercise.bank?.video_url;const safe=href&&typeof safeMediaUrl==='function'&&safeMediaUrl(href);return html.replace('<span class="pill">NO VIDEO</span>','').replace('<div class="prescription-grid">',rpExtraPhotoMarkup(exercise)+(safe?`<a class="text-btn" href="${esc(href)}" target="_blank" rel="noopener noreferrer">Open assigned video</a>`:'')+'<div class="prescription-grid">');}
 if(!demo&&/^(?:steps|daily steps|brisk walk|walking|treadmill or outdoor walk|incline treadmill walk|easy run|comfortable bike|bike intervals)$/i.test(exercise.name||''))return html.replace('<span class="pill">NO VIDEO</span>','');
 if(!demo&&(exercise.video_url||exercise.bank?.video_url))return html.replace('<div class="prescription-grid">','<p class="source-gap">This video cannot play inside the app. Ask Calum for a supported video.</p><div class="prescription-grid">');
 if(!demo)return html.replace('<span class="pill">NO VIDEO</span>','<span class="pill">Demo not yet added</span>');
 if(corrected||(!exercise.image_url&&!exercise.bank?.image_url)){html=html.replace(/<img class="exercise-photo"[^>]*>/,'');}
 html=html.replace(/<span class="pill">NO VIDEO<\/span>/,`<span class="pill">${demo.source||'RP'} technique demo</span>`);
 return html.replace('<div class="prescription-grid">',rpDemoMarkup(demo)+'<div class="prescription-grid">');
};
// The sample's shoulder press is explicitly seated to match the demonstration.
const sampleBeforeDemos=fullCoachingSample;
fullCoachingSample=function(index=0){
 const data=sampleBeforeDemos(index);
 for(const exercise of data.exercises||[]){if(exercise.name==='Dumbbell shoulder press')exercise.name='Seated dumbbell shoulder press';if(exercise.name==='Hip flexor stretch')exercise.name='Half-kneeling hip flexor stretch';if(exercise.name==='Thoracic rotation')exercise.name='Side-lying thoracic rotation';}
 return data;
};
if(typeof exerciseBankMarkup==='function'){
 const bankBeforeDemos=exerciseBankMarkup;
 exerciseBankMarkup=function(){
  const exercises=(state.data.programs||[]).flatMap(p=>(p.days||[]).flatMap(d=>d.exercises||[]));
  const missing=[...new Set(exercises.filter(e=>!rpDemoForExercise(e)&&!e.video_url&&!e.bank?.video_url).map(e=>e.name))];
  return bankBeforeDemos()+`<section class="panel"><div class="panel-head"><div><h2>Technique library · ${rpTechniqueDemos.length} movements</h2><span class="sub">Demonstrations matched to equipment and movement. External videos open on their official source; lengths vary.</span></div></div><label class="field">Find an exercise<input type="search" data-rp-search placeholder="Search presses, rows, leg work…"></label><div class="cw-guidance rp-library">${rpTechniqueDemos.map(d=>`<article data-rp-name="${esc(d.name.toLowerCase())}"><h3>${esc(d.name)}</h3>${rpDemoMarkup(d)}</article>`).join('')}</div>${missing.length?`<details><summary>${missing.length} programme movements still need matched demos</summary><ul>${missing.map(name=>`<li>${esc(name)}</li>`).join('')}</ul></details>`:''}</section>`;
 };
}

document.addEventListener('toggle',event=>{const details=event.target;if(!details.matches?.('details.rp-video'))return;const slot=details.querySelector('.rp-player-slot');if(details.open&&!slot.childElementCount)slot.append(details.querySelector('template').content.cloneNode(true));if(!details.open)slot.replaceChildren();},true);
document.addEventListener('input',event=>{if(!event.target.matches?.('[data-rp-search]'))return;const term=event.target.value.trim().toLowerCase();event.target.closest('.panel').querySelectorAll('[data-rp-name]').forEach(card=>card.hidden=!card.dataset.rpName.includes(term));});


document.addEventListener('error',event=>{const img=event.target;if(!img.matches?.('.rp-visual img'))return;const figure=img.closest('figure');if(figure)figure.hidden=true;},true);
