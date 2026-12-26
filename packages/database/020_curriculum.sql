ALTER TABLE entries DROP CONSTRAINT entries_lesson_check;
ALTER TABLE entries ADD CONSTRAINT entries_lesson_check CHECK(
 (lesson IS NULL OR (lesson IN ('harvest','shapes','habitats','letters','counting','emotions','routine','compare','travel','market','seasons','palette','reef','jetty','lift','ducklings','banquet','measure','podium','cargo','pizza','vowels','syllable','wagon','tail','swap','sign','rhymes','names','spaceword','note','dots','verbs','taste','many','reverse','question','cause','retell','small','category','sprout','rain','birds','spacewalk','materials','helpers','tracks','machine','bridges','locker','rules','chain','mirror','orders','matrix','why','stash','echo','search','errands','places','switch','reversecode','editor','body','cloud','spark','storm','newday','scale','twofeelings','hello','queue','ask','stop','invite','repair','together','listen','desk','laundry','clock','table','packing','clean','shopping','street','lost','hot','water','secret','mystery','mosaic','story','beat','hands','trail','dance','both','custom')
 AND kind IN ('school','task','result'))) AND
 ((custom IS NOT NULL) = (lesson IS NOT DISTINCT FROM 'custom' AND kind='task'))
);
