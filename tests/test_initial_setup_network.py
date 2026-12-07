import io

from openpyxl import Workbook

from services import initial_setup_network as network


def test_twenty_links_duplicate_and_wrong_source_are_independent():
    urls = [f'https://yandex.ru/maps/org/biscuit/{10000+i}/' for i in range(20)]
    source = '\n'.join(urls + ['https://yandex.ru/maps/org/10000', 'https://yandex.ru/maps/'])
    result = network.normalized_rows(network.parse_rows(source))
    assert [item['status'] for item in result] == ['new'] * 20 + ['duplicate', 'invalid']


def test_csv_and_excel_keep_platform_links_in_one_point():
    values = ['Точка А', 'Улица, 12', 'https://yandex.ru/maps/org/10001',
              'https://2gis.ru/moscow/firm/123456']
    sheet = Workbook()
    sheet.active.append(['Название', 'Адрес', 'Яндекс', '2ГИС'])
    sheet.active.append(values)
    file = io.BytesIO()
    sheet.save(file)
    parsed = network.parse_rows(network.file_text('points.xlsx', file.getvalue()))
    rows = network.normalized_rows(parsed)
    assert len(rows) == 1
    assert rows[0]['address'] == values[1]
    assert rows[0]['status'] == 'new'
    assert [link['provider'] for link in rows[0]['links']] == ['yandex', '2gis']
