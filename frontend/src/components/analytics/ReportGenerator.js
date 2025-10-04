import React, { useState } from 'react';
import { Download, FileText, BarChart3, Calendar, Filter } from 'lucide-react';
import Button from '../ui/Button';
import Card from '../ui/Card';
import DateRangePicker from './DateRangePicker';

const ReportGenerator = ({ onGenerate, loading = false }) => {
  const [reportType, setReportType] = useState('comprehensive');
  const [period, setPeriod] = useState('month');
  const [format, setFormat] = useState('json');
  const [includeCharts, setIncludeCharts] = useState(false);
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  const reportTypes = [
    { value: 'comprehensive', label: 'Comprehensive Report', description: 'All metrics and analytics' },
    { value: 'properties', label: 'Properties Report', description: 'Property-related metrics' },
    { value: 'leases', label: 'Leases Report', description: 'Lease and rental analytics' },
    { value: 'maintenance', label: 'Maintenance Report', description: 'Maintenance request analytics' },
    { value: 'inquiries', label: 'Inquiries Report', description: 'Inquiry and communication analytics' },
    { value: 'financial', label: 'Financial Report', description: 'Revenue and financial metrics' }
  ];

  const formats = [
    { value: 'json', label: 'JSON', description: 'Structured data format' },
    { value: 'csv', label: 'CSV', description: 'Spreadsheet format' },
    { value: 'pdf', label: 'PDF', description: 'Document format (coming soon)' }
  ];

  const handlePeriodChange = (newPeriod, startDate, endDate) => {
    setPeriod(newPeriod);
    if (startDate) setCustomStartDate(startDate);
    if (endDate) setCustomEndDate(endDate);
  };

  const handleGenerate = () => {
    const reportData = {
      reportType,
      period,
      format,
      includeCharts,
      ...(period === 'custom' && {
        startDate: customStartDate,
        endDate: customEndDate
      })
    };

    onGenerate(reportData);
  };

  return (
    <Card className="p-6">
      <div className="flex items-center mb-6">
        <BarChart3 className="h-6 w-6 text-primary-600 mr-2" />
        <h2 className="text-xl font-semibold text-gray-900">Generate Report</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Report Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Report Type
          </label>
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          >
            {reportTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-sm text-gray-500">
            {reportTypes.find(t => t.value === reportType)?.description}
          </p>
        </div>

        {/* Time Period */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Time Period
          </label>
          <DateRangePicker
            value={period}
            onChange={handlePeriodChange}
            showCustom={true}
          />
        </div>

        {/* Format */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Export Format
          </label>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          >
            {formats.map((fmt) => (
              <option key={fmt.value} value={fmt.value}>
                {fmt.label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-sm text-gray-500">
            {formats.find(f => f.value === format)?.description}
          </p>
        </div>

        {/* Options */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Options
          </label>
          <div className="space-y-2">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={includeCharts}
                onChange={(e) => setIncludeCharts(e.target.checked)}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              />
              <span className="ml-2 text-sm text-gray-700">Include charts and visuals</span>
            </label>
          </div>
        </div>
      </div>

      {/* Custom Date Range Inputs */}
      {period === 'custom' && (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
        </div>
      )}

      {/* Generate Button */}
      <div className="mt-6 flex justify-end">
        <Button
          onClick={handleGenerate}
          loading={loading}
          disabled={period === 'custom' && (!customStartDate || !customEndDate)}
        >
          <Download className="h-4 w-4 mr-2" />
          Generate Report
        </Button>
      </div>

      {/* Report Preview */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <h3 className="text-sm font-medium text-gray-700 mb-2">Report Preview</h3>
        <div className="text-sm text-gray-600">
          <p><strong>Type:</strong> {reportTypes.find(t => t.value === reportType)?.label}</p>
          <p><strong>Period:</strong> {period === 'custom' ? `${customStartDate} to ${customEndDate}` : period}</p>
          <p><strong>Format:</strong> {formats.find(f => f.value === format)?.label}</p>
          <p><strong>Charts:</strong> {includeCharts ? 'Included' : 'Not included'}</p>
        </div>
      </div>
    </Card>
  );
};

export default ReportGenerator;
