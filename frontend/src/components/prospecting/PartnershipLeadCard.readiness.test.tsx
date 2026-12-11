import type React from 'react';
import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { PartnershipLeadCard } from './PartnershipPipelineSections';
const props: Omit<React.ComponentProps<typeof PartnershipLeadCard>, 'lead'> = {
 mode: 'raw', compact: true, dragging: false, loading: false, nextStage: '', deferredReasonInput: '', deferredUntilInput: '',
 stagePresentation: {label:'Компания',helper:'',variant:'outline',tone:'default'}, auditPresentation:{label:'',primary:'',secondary:'',variant:'outline',tone:'default'},
 onMoveToPipeline:vi.fn(),onMoveToStage:vi.fn(),onOpenLead:vi.fn(),onDeferLead:vi.fn(),
};
it('keeps an existing conversation out of the new company selection even with an imported stage',()=>{
 render(<PartnershipLeadCard {...props} lead={{id:'one',name:'Компания',pipeline_status:'replied',partnership_stage:'imported',next_best_action:{code:'continue_conversation',label:'Проверить переписку и следующий шаг'}}}/>);
 expect(screen.getByText('Проверить переписку и следующий шаг')).toBeVisible();
 expect(screen.queryByRole('button',{name:'Выбрать для работы'})).toBeNull();
 expect(screen.getByRole('button',{name:'Открыть'})).toBeVisible();
});
it('preserves a closed contact and never presents it as a new ready lead',()=>{
 render(<PartnershipLeadCard {...props} lead={{id:'one',name:'Отказ',partnership_stage:'imported',email:'a@example.test',next_best_action:{code:'closed_contact',label:'Контакт закрыт'}}}/>);
 expect(screen.getByText('Контакт закрыт')).toBeVisible();
 expect(screen.queryByRole('button',{name:'Выбрать для работы'})).toBeNull();
});
it('does not count a website alone as a usable contact',()=>{
 render(<PartnershipLeadCard {...props} lead={{id:'one',name:'Компания',website:'https://example.test'}}/>);
 expect(screen.getByText('Нужен контакт')).toBeVisible();
 expect(screen.queryByText('Готово к письму')).toBeNull();
});
