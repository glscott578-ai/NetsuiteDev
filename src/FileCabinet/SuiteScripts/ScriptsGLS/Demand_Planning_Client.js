/**
 *@NApiVersion 2.x
 *@NScriptType ClientScript
 */

define(['N/log', 'N/url', 'N/format', 'N/search'], function (log, url, format, search) {
  function pageInit(context) {
    jQuery(document).ready(function () {
      jQuery('.chartbutton').click(getChartData);
      jQuery('.mybutton').click(addRemoveForecasts);
    });
  }
  return {
    pageInit: pageInit,
  };

  function addRemoveForecasts() {
    var buttonValue = jQuery(this).val();
    var parameter = buttonValue == 'Exclude Forecasts' ? 'excluded' : 'included';
    window.location.assign(
      url.resolveScript({
        scriptId: 'customscript_demand_planning_suitelet',
        deploymentId: 'customdeploy1',
        params: {
          forecasts: parameter,
        },
      })
    );
  }

  function getTransactionUrl(recordType, recordId) {
    return url.resolveRecord({
      recordType: recordType,
      recordId: recordId,
    }) + '&whence=';
  }

  function getLabelHTML(obj) {
    console.log(obj);
    var i;
    var poLines = '';
    var soLines = '';
    var forecastLines = '';
    var html = obj['date'] + '<br><br>';

    if (obj['arriving'].length > 0) {
      poLines = 'Scheduled to Arrive:<table class="labelTable">';
      for (i = 0; i < obj['arriving'].length; i++) {
        poLines += '<tr><td>';
        poLines += '<a style="color: aqua; text-decoration: underline;" href="' + getTransactionUrl(obj['arriving'][i].type, obj['arriving'][i].id) + '" target="_blank">' + obj['arriving'][i].name + '</a></td>';
        poLines += '<td>' + obj['arriving'][i].entity + '</td>';
        poLines += '<td><b>' + obj['arriving'][i].qty + '</b></td>';
        poLines += '</tr>';
      }
      poLines += '</table>';
    }

    if (obj['committed'].length > 0) {
      soLines = 'Scheduled to Ship:<br><table class="labelTable">';
      for (i = 0; i < obj['committed'].length; i++) {
        soLines += '<tr><td>';
        soLines += '<a style="color: aqua; text-decoration: underline;" href="' + getTransactionUrl(obj['committed'][i].type, obj['committed'][i].id) + '" target="_blank">' + obj['committed'][i].name + '</a>';
        soLines += '<td>' + obj['committed'][i].entity + '</td>';
        soLines += '<td>' + obj['committed'][i].rep + '</td>';
        soLines += '<td><b>' + Math.abs(obj['committed'][i].qty) + '</b></td>';
        soLines += '</tr>';
      }
      soLines += '</table>';
    }
    if (obj['forecast'].length > 0) {
      forecastLines = 'Forecasted:<br><table class="labelTable">';
      for (i = 0; i < obj['forecast'].length; i++) {
        forecastLines += '<tr><td>';
        forecastLines += '<a style="color: aqua; text-decoration: underline;" href="' + getTransactionUrl(obj['forecast'][i].type, obj['forecast'][i].id) + '" target="_blank">' + obj['forecast'][i].name + '</a>';
        forecastLines += '<td>' + obj['forecast'][i].entity + '</td>';
        forecastLines += '<td>' + obj['forecast'][i].rep + '</td>';
        forecastLines += '<td>' + obj['forecast'][i].probability + '</td>';
        forecastLines += '<td><b>' + Math.abs(obj['forecast'][i].qty) + '</b></td>';
        forecastLines += '</tr>';
      }
      forecastLines += '</table>';
    }

    html += poLines + soLines + forecastLines;
    return html;
  }

  function createChart(chartObj) {
    var activePoint = null;
    Highcharts.removeEvent(Highcharts.Point);
    Highcharts.addEvent(Highcharts.Point, 'click', function () {
      if (this.series.options.className.indexOf('popup-on-click') !== -1) {
        var tranObj = chartObj['data'][this.category];
        var label = getLabelHTML(tranObj);
        var chart = this.series.chart;

        var text = label;

        var anchorX = this.plotX + this.series.xAxis.pos;
        var anchorY = this.plotY + this.series.yAxis.pos;

        var align = anchorX < chart.chartWidth / 2 ? 'left' : 'right';
        var x = align === 'left' ? anchorX + 10 : anchorX - 10;
        var y = anchorY - 20;

        if (activePoint === null) {
          chart.sticky = chart.renderer
            .label(text, x, y, 'callout', anchorX, anchorY, true)
            .attr({
              align: align,
              fill: 'rgba(0, 0, 0, 0.75)',
              padding: 10,
              zIndex: 7,
            })
            .css({
              color: '#FFFFFF',
            })
            .add();
          activePoint = this.id;
        } else if (this.id === activePoint) {
          chart.sticky.destroy();
          activePoint = null;
        } else {
          chart.sticky.attr({ align: align, text: text }).animate({ x: x, y: y, anchorX: anchorX, anchorY: anchorY });
          activePoint = this.id;
        }
      }
    });

    Highcharts.chart('container', {
      chart: {
        type: 'spline',
      },
      title: {
        text: chartObj['itemName'],
      },
      subtitle: {
        text: chartObj['locationName'],
      },
      tooltip: {
        formatter: function () {
          var tooltip = '<b>' + chartObj['data'][this.point.category].date;
          tooltip += '</b><br><br>Proj. Stock: <b>' + this.point.y.toLocaleString() + '</b>';
          // tooltip += '<br>Excluding Forecast: <b>' + chartObj['data'][this.point.category].stockNoForecast.toLocaleString() + '</b>';
          return tooltip;
        },
        // shared: true,
      },
      xAxis: {
        title: {
          text: 'Days Out',
        },
        labels: {
          // step: 30,
        },
        plotLines: [
          {
            color: '#FF0000',
            width: 2,
            value: chartObj['leadTime'],
            zIndex: 2,
          },
        ],
      },
      yAxis: {
        title: {
          text: 'Projected Stock',
        },
        plotBands: [
          {
            from: -40000,
            to: 0,
            color: '#FFD6DD',
            zIndex: 1,
          },
          {
            from: 0,
            to: chartObj['minStock'],
            color: '#FFFFD6',
            label: {
              text: 'Below Min Stock',
              align: 'left',
            },
            zIndex: 1,
          },
          {
            from: chartObj['maxStock'],
            to: 100000,
            color: '#FFFFD6',
            label: {
              text: 'Over Max Stock',
              align: 'left',
            },
            zIndex: 1,
          },
        ],
      },
      plotOptions: {
        series: {
          cursor: 'pointer',
          className: 'popup-on-click',
          marker: {
            lineWidth: 1,
          },
        },
        line: {
          dataLabels: {
            enabled: false,
          },
          enableMouseTracking: false,
        },
      },
      series: chartObj['series'],
    });
    jQuery('#container').css('display', 'block');
  }

  function getChartData() {
    var buttonValue = jQuery('#mybutton').val();
    var ids = jQuery(this).attr('id').split('_');
    console.log(ids);
    var leadTime = parseInt(jQuery(this).parent().next().html());
    var minStock = parseInt(jQuery(this).parent().next().next().html());
    var maxStock = parseInt(jQuery(this).parent().next().next().next().html());
    var onHand = parseInt(jQuery(this).parent().next().next().next().next().html());

    var d = new Date();
    var today = d.toLocaleString('en-US', { dateStyle: 'short' });

    var item = ids[0];
    var itemName = ids[1];
    var location = ids[2];
    if (location == 'total') {
      location = [4, 8, 116];
    }

    var locationName = jQuery(this).parent().html();
    var itemFilter = search.createFilter({ name: 'item', operator: search.Operator.ANYOF, values: item });
    var locationFilter = search.createFilter({ name: 'location', operator: search.Operator.ANYOF, values: location });

    var s = search.load({ id: 1720 });
    s.filters.push(itemFilter);
    s.filters.push(locationFilter);
    var col = s.columns;
    var resultSet = s.run();

    var dataObj = { 0: { sum: 0, sumNoForecast: 0, date: today, committed: [], arriving: [], forecast: [] } };

    resultSet.each(function (row) {
      var day = parseInt(row.getValue(col[2]));
      if (day < 0) {
        day = 0;
      }
      var group = row.getValue(col[3]);
      if (buttonValue == 'Include Forecasts' && group == 'forecast') {
        return true;
      }
      var tranId = row.id;
      var tranName = row.getValue(col[4]);
      var rep = row.getText(col[5]);
      var qty = parseInt(row.getValue(col[6]));
      var entity = row.getValue(col[7]);
      var type = row.getValue(col[8]).toLowerCase();
      var date = row.getValue(col[9]);
      var probability = row.getValue(col[10]).replace('.0', '');
      var tranObj = { id: tranId, name: tranName, rep: rep, qty: qty, entity: entity, type: type, date: date, probability: probability };

      if (!dataObj[day]) {
        dataObj[day] = { sum: 0, sumNoForecast: 0, date: date, committed: [], arriving: [], forecast: [] };
      }
      dataObj[day]['sum'] += qty;
      if (group != 'forecast') {
        dataObj[day]['sumNoForecast'] += qty;
      }
      dataObj[day][group].push(tranObj);

      return true;
    });
    var currentStock1 = onHand;
    var currentStock2 = onHand;

    for (x in dataObj) {
      currentStock1 += dataObj[x].sum;
      dataObj[x]['stock'] = currentStock1;
      currentStock2 += dataObj[x].sumNoForecast;
      dataObj[x]['stockNoForecast'] = currentStock2;
    }

    var series = [
      { name: 'Proj Stock', data: [] },
      // { name: 'Proj Stock w/o Forecast', data: [] },
    ];

    for (x in dataObj) {
      series[0]['data'].push([parseInt(x), dataObj[x].stock]);
      // series[1]['data'].push([parseInt(x), dataObj[x].stockNoForecast]);
    }
    var chartObj = {
      data: dataObj,
      series: series,
      itemName: itemName,
      locationName: locationName,
      leadTime: leadTime,
      minStock: minStock,
      maxStock: maxStock,
    };
    createChart(chartObj);
  }
});
