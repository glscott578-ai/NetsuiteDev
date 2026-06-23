/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 */
define(['N/ui/serverWidget', 'N/search', 'N/format', 'N/log', 'N/url'], function (ui, search, format, log, url) {
  function onRequest(context) {
    var forecastParameter = context.request.parameters.forecasts;
    var forecasts = forecastParameter ? forecastParameter : 'included';
    var obj = getItemData();
    addTransactionData(obj, forecasts);
    cleanObject(obj);

    var form = ui.createForm({
      title: 'Demand Planning',
      hideNavBar: false,
    });
    form.clientScriptModulePath = 'SuiteScripts/ScriptsGLS/Demand_Planning_Client.js';

    var htmlField = form.addField({
      id: 'custpage_html_field',
      type: ui.FieldType.INLINEHTML,
      label: ' ',
    });
    htmlField.defaultValue = getXML(obj, forecasts);

    context.response.writePage(form);
  }
  return {
    onRequest: onRequest,
  };
  function getXML(obj, forecasts) {
    var buttonText = forecasts == 'included' ? 'Exclude Forecasts' : 'Include Forecasts';
    var xml = '';
    xml += '<style type="text/css">';
    xml += '.highcharts-figure,.highcharts-data-table table {min-width: 360px;max-width: 800px;margin: 1em auto;}';
    xml +=
      '.highcharts-data-table table {font-family: Verdana, sans-serif;border-collapse: collapse;border: 1px solid #ebebeb;margin: 10px auto;text-align: center;width: 100%;max-width: 1000px;}';
    xml += '.highcharts-data-table caption {padding: 1em 0;font-size: 1.2em;color: #555;}';
    xml += '.highcharts-data-table th {font-weight: 600;padding: 0.5em;}';
    xml += '.highcharts-data-table td,.highcharts-data-table th,.highcharts-data-table caption {padding: 0.5em;}';
    xml += '.highcharts-data-table thead tr,.highcharts-data-table tr:nth-child(even) {background: #f8f8f8;}';
    xml += '.highcharts-data-table tr:hover {background: #f1f7ff;}';

    xml += 'table.maintable {width: 100%; border-collapse: collapse; text-align: center; position: absolute;}';
    xml += 'table.maintable td {border-collapse: collapse; border: 1px dotted black;font-size: 12px; padding: 2px;}';
    xml += 'table.labelTable td {border-collapse: collapse; padding-right: 8px;}';
    xml +=
      'table.maintable thead {position: sticky; top: 0; background: #1C6EA4;background: -moz-linear-gradient(top, #5592bb 0%, #327cad 66%, #1C6EA4 100%);background: -webkit-linear-gradient(top, #5592bb 0%, #327cad 66%, #1C6EA4 100%);background: linear-gradient(to bottom, #5592bb 0%, #327cad 66%, #1C6EA4 100%);border-bottom: 2px solid #444444;}';
    xml += 'table.maintable thead th {padding: 3px; font-size: 14px;font-weight: bold;color: #FFFFFF;text-align: center;border-left: 2px solid #D0E4F5;}';
    xml += 'tr.totalroweven, tr.batteryroweven {background: #E0FFFF;}';
    xml += 'tr.totalroweven td, tr.totalrowodd td {font-family: Trebuchet MS, sans-serif;font-size: 14px;font-weight: bold}';
    xml += 'a.detail {font-size: 10px; padding: 2px;}';
    xml += 'span.chartbutton {margin-left: 5px; font-size: 13px; background: lightgrey;}';
    xml += 'span.chartbutton:hover {background: darkgrey;}';
    xml += '#container {height: 600px; display: none;}';
    xml += '#outer-container {position: absolute; left: 2%; width: 96%;margin: 0 auto;}';
    xml += '</style>';

    xml += '<script src="https://code.highcharts.com/highcharts.js"></script>';
    xml += '<script src="https://code.highcharts.com/modules/series-label.js"></script>';
    xml += '<script src="https://code.highcharts.com/modules/data.js"></script>';
    xml += '<script src="https://code.highcharts.com/modules/drilldown.js"></script>';
    xml += '<script src="https://code.highcharts.com/modules/exporting.js"></script>';
    xml += '<script src="https://code.highcharts.com/modules/export-data.js"></script>';
    xml += '<script src="https://code.highcharts.com/modules/accessibility.js"></script>';
    xml += '<script src="https://kit.fontawesome.com/aa020fa425.js" crossorigin="anonymous"></script>';

    xml += '<div>';

    xml += '<input type="button" value="' + buttonText + '" class="mybutton" id="mybutton" style="padding: 2px;">';

    xml += '</div>';

    // xml += '<div id="outer-container">';
    xml += '<figure class="highcharts-figure">';
    xml += '<div id="outer-container">';
    xml += '<div id="container"></div>';
    // xml += '</figure>';

    var today = new Date();
    var leadDate = today.setDate(today.getDate() + 112);
    var leadPlus30Date = today.setDate(today.getDate() + 30);
    var d1 = format.format({ value: new Date(leadDate), type: format.Type.DATE });
    var d2 = format.format({ value: new Date(leadPlus30Date), type: format.Type.DATE });
    xml += '<table class="maintable">';
    xml += '<thead>';
    xml += '<tr>';
    xml += '<th colspan="7" style="border-style: none; background-color: white"></th>';
    xml += '<th colspan="4">Inside Lead Time (' + d1 + ')</th>';
    xml += '<th colspan="4">Lead + 30 (' + d2 + ')</th>';
    xml += '<th colspan="4">Beyond</th>';

    xml += '</tr>';
    xml += '<tr class="headerrow">';
    xml += '<th>Item</th>';
    xml += '<th>Location</th>';
    xml += '<th>Lead Time</th>';
    xml += '<th>Min Stock</th>';
    xml += '<th>Max Stock</th>';
    xml += '<th>On Hand</th>';
    xml += '<th>Late POs</th>';
    xml += '<th>Committed</th>';
    xml += '<th>Arriving</th>';
    xml += '<th>Forecast</th>';
    xml += '<th>Proj Stock</th>';
    xml += '<th>Committed</th>';
    xml += '<th>Arriving</th>';
    xml += '<th>Forecast</th>';
    xml += '<th>Proj Stock</th>';
    xml += '<th>Committed</th>';
    xml += '<th>Arriving</th>';
    xml += '<th>Forecast</th>';
    xml += '<th>Proj Stock</th>';
    xml += '</tr>';
    xml += '</thead>';

    var itemNum = 0;
    for (x in obj) {
      var suiteletURL = url.resolveScript({
        scriptId: 'customscript_product_avail_suitelet',
        deploymentId: 'customdeploy1',
        params: {
          custpage_item: x,
          custpage_location: -1,
        },
      });
      var rowType;
      itemNum % 2 == 0 ? (rowType = 'even') : (rowType = 'odd');
      var locationIds = Object.keys(obj[x]['locations']);
      var locationCount = locationIds.length;
      xml += '<tr class="totalrow' + rowType + '">';
      xml += '<td rowspan="' + locationCount + '" style="text-decoration: underline solid black;" id="' + x + '">';
      xml += '<a href="https://4961221.app.netsuite.com/app/common/item/item.nl?id=' + x + '&whence=" target="_blank">' + obj[x]['itemName'] + '</a>';
      xml += '<br>';
      xml += '<a class="detail" href="' + suiteletURL + '" target="_blank">View Detail</a>';
      xml += '</td>';
      for (y in obj[x]['locations']) {
        if (y != locationIds[0]) {
          xml += '<tr class="batteryrow' + rowType + '">';
        }
        xml += '<td>';
        xml += obj[x]['locations'][y]['name'];
        xml += '<span id="' + x + '_' + obj[x]['itemName'] + '_' + y + '" class="chartbutton"><i class="fas fa-chart-line"></i></span>';
        xml += '</td>';
        xml += '<td>';
        xml += obj[x]['locations'][y]['leadTime'];
        xml += '</td>';
        xml += '<td>';
        xml += obj[x]['locations'][y]['safetyStock'];
        xml += '</td>';
        xml += '<td>';
        xml += obj[x]['locations'][y]['maxStock'];
        xml += '</td>';
        xml += '<td>';
        xml += obj[x]['locations'][y]['onHand'];
        xml += '</td>';
        xml += '<td style="border-right: 2px solid black">';
        xml += obj[x]['locations'][y]['latePOs'];
        xml += '</td>';

        xml += '<td>';
        xml += obj[x]['locations'][y]['committedInsideLead'];
        xml += '</td>';
        xml += '<td>';
        xml += obj[x]['locations'][y]['arrivingInsideLead'];
        xml += '</td>';
        xml += '<td>';
        xml += obj[x]['locations'][y]['forecastInsideLead'];
        xml += '</td>';
        var projAtLead = obj[x]['locations'][y].projAtLead();
        if (projAtLead > obj[x]['locations'][y]['maxStock']) {
          xml += '<td style="color: orange; border-right: 2px solid black">';
        } else if (projAtLead < obj[x]['locations'][y]['safetyStock']) {
          xml += '<td style="color: red; border-right: 2px solid black">';
        } else {
          xml += '<td style="border-right: 2px solid black">';
        }
        xml += projAtLead;
        xml += '</td>';

        xml += '<td>';
        xml += obj[x]['locations'][y]['committedLeadPlus30'];
        xml += '</td>';
        xml += '<td>';
        xml += obj[x]['locations'][y]['arrivingLeadPlus30'];
        xml += '</td>';
        xml += '<td>';
        xml += obj[x]['locations'][y]['forecastLeadPlus30'];
        xml += '</td>';
        var projLeadPlus30 = obj[x]['locations'][y].projLeadPlus30();
        if (projLeadPlus30 > obj[x]['locations'][y]['maxStock']) {
          xml += '<td style="color: orange; border-right: 2px solid black">';
        } else if (projLeadPlus30 <= obj[x]['locations'][y]['safetyStock']) {
          xml += '<td style="color: red; border-right: 2px solid black">';
        } else {
          xml += '<td style="border-right: 2px solid black">';
        }
        xml += projLeadPlus30;
        xml += '</td>';
        xml += '<td>';
        xml += obj[x]['locations'][y]['committedBeyond'];
        xml += '</td>';
        xml += '<td>';
        xml += obj[x]['locations'][y]['arrivingBeyond'];
        xml += '</td>';
        xml += '<td>';
        xml += obj[x]['locations'][y]['forecastBeyond'];
        xml += '</td>';
        var projBeyond = obj[x]['locations'][y].projBeyond();
        if (projBeyond > obj[x]['locations'][y]['maxStock']) {
          xml += '<td style="color: orange; border-right: 2px solid black">';
        } else if (projBeyond <= obj[x]['locations'][y]['safetyStock']) {
          xml += '<td style="color: red; border-right: 2px solid black">';
        } else {
          xml += '<td style="border-right: 2px solid black">';
        }
        xml += projBeyond;
        xml += '</td>';

        xml += '</tr>';
      }
      itemNum += 1;
    }

    xml += '</table>';
    xml += '</figure>';

    return xml;
  }

  function addTransactionData(obj, forecasts) {
    var transSearch = search.load({ id: 1718 }).run();
    var col = transSearch.columns;

    transSearch.each(function (row) {
      var itemId = row.getValue(col[0]);
      var locationId = row.getValue(col[1]);
      var group = row.getValue(col[2]);
      var daysOut = parseInt(row.getValue(col[5]));
      var qty = parseInt(row.getValue(col[6]));

      if (forecasts == 'excluded' && group == 'forecast') {
        return true;
      }

      if (daysOut < 0 && group == 'arriving') {
        obj[itemId]['locations'][locationId]['latePOs'] += qty;
      } else if (daysOut <= obj[itemId]['locations'][locationId]['leadTime']) {
        obj[itemId]['locations'][locationId][group + 'InsideLead'] += qty;
      } else if (daysOut <= obj[itemId]['locations'][locationId]['leadTime'] + 30) {
        obj[itemId]['locations'][locationId][group + 'LeadPlus30'] += qty;
      } else {
        obj[itemId]['locations'][locationId][group + 'Beyond'] += qty;
      }

      // if (locationId != 106) {
      if (daysOut < 0 && group == 'arriving') {
        obj[itemId]['locations']['total']['latePOs'] += qty;
      } else if (daysOut <= obj[itemId]['locations']['total']['leadTime']) {
        obj[itemId]['locations']['total'][group + 'InsideLead'] += qty;
      } else if (daysOut <= obj[itemId]['locations']['total']['leadTime'] + 30) {
        obj[itemId]['locations']['total'][group + 'LeadPlus30'] += qty;
      } else {
        obj[itemId]['locations']['total'][group + 'Beyond'] += qty;
      }
      // }

      return true;
    });
  }

  function cleanObject(obj) {
    for (x in obj) {
      for (y in obj[x]['locations']) {
        if (
          obj[x]['locations'][y]['onHand'] == 0 &&
          obj[x]['locations'][y]['arrivingInsideLead'] == 0 &&
          obj[x]['locations'][y]['arrivingLeadPlus30'] == 0 &&
          obj[x]['locations'][y]['arrivingBeyond'] == 0 &&
          obj[x]['locations'][y]['committedInsideLead'] == 0 &&
          obj[x]['locations'][y]['committedLeadPlus30'] == 0 &&
          obj[x]['locations'][y]['committedBeyond'] == 0 &&
          obj[x]['locations'][y]['forecastInsideLead'] == 0 &&
          obj[x]['locations'][y]['forecastLeadPlus30'] == 0 &&
          obj[x]['locations'][y]['forecastBeyond'] == 0
        ) {
          delete obj[x]['locations'][y];
        }
      }
      var itemLocations = Object.keys(obj[x]['locations']);
      if (itemLocations.length == 0) {
        delete obj[x];
      }
    }
  }

  function getItemData() {
    var itemObj = {};
    var itemSearch = search.load({ id: 1717 }).run();
    var col = itemSearch.columns;
    itemSearch.each(function (row) {
      var itemId = row.getValue(col[6]);
      var itemName = row.getValue(col[0]);
      var locationId = row.getValue(col[1]);
      var locationName = row.getValue(col[2]);
      var onHand = parseInt(row.getValue(col[3]));
      var leadTime = parseInt(row.getValue(col[4]));
      var safetyStock = parseInt(row.getValue(col[5]));
      var maxStock = safetyStock * 2;

      if (!itemObj[itemId]) {
        itemObj[itemId] = {
          itemName: itemName,
          locations: {
            total: {
              name: 'All',
              onHand: 0,
              leadTime: 300,
              safetyStock: 0,
              maxStock: 0,
              latePOs: 0,
              arrivingInsideLead: 0,
              arrivingLeadPlus30: 0,
              arrivingBeyond: 0,
              committedInsideLead: 0,
              committedLeadPlus30: 0,
              committedBeyond: 0,
              forecastInsideLead: 0,
              forecastLeadPlus30: 0,
              forecastBeyond: 0,
              projAtLead: function () {
                return this.onHand + this.arrivingInsideLead - this.committedInsideLead - this.forecastInsideLead;
              },
              projLeadPlus30: function () {
                return this.projAtLead() + this.arrivingLeadPlus30 - this.committedLeadPlus30 - this.forecastLeadPlus30;
              },
              projBeyond: function () {
                return this.projLeadPlus30() + this.arrivingBeyond - this.committedBeyond - this.forecastBeyond;
              },
            },
          },
        };
      }
      itemObj[itemId]['locations'][locationId] = {
        name: locationName,
        onHand: onHand,
        leadTime: leadTime,
        safetyStock: safetyStock,
        maxStock: maxStock,
        latePOs: 0,
        arrivingInsideLead: 0,
        arrivingLeadPlus30: 0,
        arrivingBeyond: 0,
        committedInsideLead: 0,
        committedLeadPlus30: 0,
        committedBeyond: 0,
        forecastInsideLead: 0,
        forecastLeadPlus30: 0,
        forecastBeyond: 0,
        projAtLead: function () {
          return this.onHand + this.arrivingInsideLead - this.committedInsideLead - this.forecastInsideLead;
        },
        projLeadPlus30: function () {
          return this.projAtLead() + this.arrivingLeadPlus30 - this.committedLeadPlus30 - this.forecastLeadPlus30;
        },
        projBeyond: function () {
          return this.projLeadPlus30() + this.arrivingBeyond - this.committedBeyond - this.forecastBeyond;
        },
      };

      itemObj[itemId]['locations']['total'].onHand += onHand;
      itemObj[itemId]['locations']['total'].safetyStock += safetyStock;
      itemObj[itemId]['locations']['total'].maxStock += maxStock;
      if (itemObj[itemId]['locations']['total'].leadTime > leadTime) {
        itemObj[itemId]['locations']['total'].leadTime = leadTime;
      }

      return true;
    });
    return itemObj;
  }
});
