import unittest, json, csv
from pathlib import Path
from statistics_report import sign_test, robust_trend, predictive, monitor

class AnalysisChecks(unittest.TestCase):
    def test_exact_sign(self):
        self.assertEqual(sign_test([-1]*12)['p'],2/4096)
        self.assertEqual(sign_test([1,0,-2]),dict(up=1,down=1,ties=1,p=1))
        self.assertIsNone(sign_test([0,0])['p'])

    def test_trend_outlier(self):
        history=[20-i for i in range(12)]
        history[5]=96
        self.assertEqual(robust_trend(history),(8,.5))

    def test_predictive_tails(self):
        self.assertAlmostEqual(predictive(1,1,1,2),1)
        self.assertLess(predictive(0,16,70,260),.05)
        self.assertGreater(predictive(4,16,70,260),.05)

    def test_no_future_leakage(self):
        values=[(str(i),20,100) for i in range(12)]+[('12',1,100)]
        for metric in ['CTR','Checkout']:
            self.assertEqual(monitor(values[:12],metric),[])
            self.assertEqual(monitor(values,metric),monitor(values+[('13',100,100)],metric)[:1])
            self.assertTrue(monitor(values,metric)[0]['flag'])

    def test_live_data(self):
        study=json.loads(Path('tests/statistics.json').read_text())
        self.assertEqual(len(study['signals']),48)
        self.assertEqual(len(study['pairs']),4)
        self.assertEqual([r['down'] for r in study['pairs']],[12,12,6,5])
        self.assertAlmostEqual(study['pairs'][1]['adjusted'],.001953125)
        self.assertEqual(study['pairs'][3]['adjusted'],1)
        nov=next(x for x in study['signals'] if x['month']=='2024-11' and x['metric']=='Checkout')
        self.assertEqual((nov['total'],nov['count'],nov['flag']),(16,0,True))

    def test_landing(self):
        landing=Path('public/index.html').read_text()
        self.assertEqual(landing.count('<circle '),36)
        self.assertIn('dashboard.html#evidence',landing)
        self.assertNotIn('@@',landing)
        self.assertEqual(Path('ShopEasy.html').read_bytes(),Path('public/dashboard.html').read_bytes())
        with open('tests/annual.csv') as f:
            a,b,c=csv.DictReader(f)
        self.assertEqual(int(c['clicks'])-int(b['clicks']),-511370)
        self.assertEqual(round(100*(1-int(c['clicks'])/int(b['clicks'])),1),84.6)
        self.assertTrue(all(str(r['ctr_pct'])+'%' in landing for r in (b,c)))

if __name__=='__main__': unittest.main()
