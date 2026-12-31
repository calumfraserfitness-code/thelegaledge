#!/usr/bin/env python3
"""Validate the unsigned template without requiring Apple signing or Health permissions."""
from pathlib import Path
import plistlib

p = Path(__file__).with_name('Legal-Edge-Steps.unsigned.shortcut')
with p.open('rb') as file:
    workflow = plistlib.load(file)
actions = workflow['WFWorkflowActions']
assert workflow['WFWorkflowName'] == 'Legal Edge Steps'
assert len(actions) >= 1
assert all(isinstance(a['WFWorkflowActionParameters'], dict) for a in actions)
params = [a['WFWorkflowActionParameters'] for a in actions]
uuids = [a['UUID'] for a in params]
assert len(set(uuids)) == len(uuids), 'Duplicate action UUID'

def walk(value):
    if isinstance(value, dict):
        if 'OutputUUID' in value:
            assert value['OutputUUID'] in uuids, 'Missing action reference'
        for item in value.values():
            walk(item)
    elif isinstance(value, list):
        for item in value:
            walk(item)
walk(workflow)
questions = workflow['WFWorkflowImportQuestions']
assert len(questions) == 2
for q in questions:
    assert 0 <= q['ActionIndex'] < len(params)
    assert q['ParameterKey'] in params[q['ActionIndex']]
assert params[questions[0]['ActionIndex']]['WFTextActionText'] == 'PASTE_YOUR_PRIVATE_KEY'
assert questions[0]['DefaultValue'] == ''
ids = [a['WFWorkflowActionIdentifier'] for a in actions]
assert ids.count('is.workflow.actions.filter.health.quantity') == 1
assert ids.count('is.workflow.actions.downloadurl') == 1
assert 'is.workflow.actions.showresult' == ids[-1]
allowed = {'comment','gettext','date','format.date','filter.health.quantity','repeat.each','properties.health.quantity','text.combine','downloadurl','showresult'}
assert all(x.startswith('is.workflow.actions.') and x.removeprefix('is.workflow.actions.') in allowed for x in ids), 'Unexpected action; review the template before distribution'
request = params[ids.index('is.workflow.actions.downloadurl')]
assert request['WFURL'] == 'https://baxvhilvrhshlfizakak.supabase.co/functions/v1/health-device-ingest'
assert request['WFHTTPMethod'] == 'POST' and request['WFHTTPBodyType'] == 'JSON'
print(f'Validated unsigned plist: {len(actions)} actions, unique references, setup questions, read-only steps and one private receiver. Signing and physical iPhone verification are separate gates.')
