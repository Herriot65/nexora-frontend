// Empty read-contract fixture for earlier navigation/configuration suites.
// Financial acceptance uses manually checked backend fixtures and real Django.
export const emptyGlobalPerformance = () => ({
 scope:{journal:'all',journal_type:'trading',include_synthetic:false},
 metrics:{total_trades:0,open_count:0,closed_count:0,r_eligible_count:0,missing_r_count:0,wins:0,losses:0,break_even:0,total_r:null,average_r:null,win_rate:null,profit_factor_r:null},
 currencies:[],series:[],normalized_max_drawdown_r:null,series_truncated:false,
 by_journal:{rows:[],truncated:false},by_asset:{rows:[],truncated:false},monthly:{rows:[],truncated:false},yearly:{rows:[],truncated:false},by_day:{rows:[],truncated:false},by_hour:{rows:[],truncated:false}
});
