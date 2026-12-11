import { expect,it,vi } from 'vitest';
import {loadPartnershipDrafts,loadPartnershipBatches,loadPartnershipLeads} from './partnershipApi';
const request=vi.hoisted(()=>vi.fn().mockResolvedValue({items:[]}));
vi.mock('@/lib/auth_new',()=>({newAuth:{makeRequest:request}}));
it('keeps letters and send batches in the explicitly selected group',async()=>{await loadPartnershipDrafts('business','selected group');await loadPartnershipBatches('business','selected group');expect(request).toHaveBeenCalledWith('/partnership/drafts?business_id=business&search_task_id=selected%20group',{method:'GET'});expect(request).toHaveBeenCalledWith('/partnership/send-batches?business_id=business&search_task_id=selected%20group',{method:'GET'});});

it('sends the selected company filter along with cabinet, search and page',async()=>{
 request.mockClear();
 await loadPartnershipLeads({businessId:'cabinet',stage:'all',pilotCohort:'all',query:'',companyFilter:'excluded',searchTaskId:'search',limit:100,offset:100});
 const url = new URL(request.mock.calls[0][0], 'https://example.test');
 expect(Object.fromEntries(url.searchParams)).toEqual({business_id:'cabinet',company_filter:'excluded',search_task_id:'search',limit:'100',offset:'100'});
 await loadPartnershipLeads({businessId:'other',stage:'all',pilotCohort:'all',query:'',companyFilter:'all'});
 expect(request.mock.calls[1][0]).toBe('/partnership/leads?business_id=other');
});
