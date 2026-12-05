import sys,unittest,sqlite3
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from cricket_rules import flags,overs,parse_overs
from query import connect,player,scorecard,matchup
class Rules(unittest.TestCase):
    def test_wide(self):self.assertEqual(flags(0,1,'wides',0,None),(0,0,1,0,0))
    def test_no_ball(self):self.assertEqual(flags(4,1,'noballs',0,None),(0,1,5,0,0))
    def test_byes(self):self.assertEqual(flags(0,2,'byes',0,None),(1,1,0,0,0))
    def test_legbyes(self):self.assertEqual(flags(0,2,'legbyes',0,None),(1,1,0,0,0))
    def test_penalty(self):self.assertEqual(flags(0,5,'penalty',0,None),(1,1,0,0,0))
    def test_runout(self):self.assertEqual(flags(0,0,'',1,'run out'),(1,1,0,0,1))
    def test_retired(self):self.assertEqual(flags(0,0,'',1,'retired hurt')[-2:],(0,0));self.assertEqual(flags(0,0,'',1,'retired out')[-2:],(0,1))
    def test_stumped_wide(self):self.assertEqual(flags(0,1,'wides',1,'stumped'),(0,0,1,1,1))
    def test_unknown(self):
        with self.assertRaises(ValueError):flags(0,0,'',1,'unknown')
    def test_overs(self):self.assertEqual(overs(118),'19.4');self.assertEqual(parse_overs('9.2'),56)
class Database(unittest.TestCase):
    @classmethod
    def setUpClass(cls):cls.db=connect()
    @classmethod
    def tearDownClass(cls):cls.db.close()
    def q(self,s):return self.db.execute(s).fetchone()[0]
    def test_counts(self):self.assertEqual(self.q('SELECT count(*) FROM matches'),1095);self.assertEqual(self.q('SELECT count(*) FROM deliveries'),260920)
    def test_fk(self):self.assertEqual(self.db.execute('PRAGMA foreign_key_check').fetchall(),[])
    def test_alias(self):self.assertEqual(player(self.db,'V Kohli')['id'],player(self.db,'Virat Kohli')['id'])
    def test_kohli_runs(self):self.assertEqual(player(self.db,'V Kohli')['batting']['runs'],8004)
    def test_first_match(self):self.assertEqual([r['runs'] for r in scorecard(self.db,335982)],[222,82])
    def test_non_striker_dismissals(self):self.assertEqual(self.q('SELECT SUM(dismissals) FROM batting_scorecard'),self.q('SELECT SUM(team_wicket) FROM deliveries'))
    def test_super_over(self):self.assertEqual(self.q('SELECT SUM(runs) FROM batting_career'),self.q('SELECT SUM(batter_runs) FROM regular_deliveries'))
    def test_standings(self):self.assertEqual(self.q('SELECT SUM(played) FROM league_standings'),2058);self.assertEqual(self.q('SELECT SUM(points) FROM league_standings'),2058)
    def test_matchup(self):self.assertGreater(matchup(self.db,'V Kohli','JJ Bumrah')['balls'],0)
    def test_read_only(self):
        with self.assertRaises(sqlite3.OperationalError):self.db.execute('DELETE FROM matches')
if __name__=='__main__':unittest.main()
