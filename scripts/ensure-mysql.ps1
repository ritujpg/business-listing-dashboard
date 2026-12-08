$ErrorActionPreference = 'Stop'
$serviceName = 'MySQL80'
$service = Get-Service -Name $serviceName -ErrorAction SilentlyContinue

if (-not $service) {
    [Console]::Error.WriteLine("ERROR: Windows service '$serviceName' was not found. Install MySQL Server or verify the service name.")
    exit 1
}

if ($service.Status -ne 'Running') {
    Write-Output "MySQL service '$serviceName' is stopped. Attempting to start it..."
    try {
        Start-Service -Name $serviceName -ErrorAction Stop
        $service.WaitForStatus('Running', [TimeSpan]::FromSeconds(30))
    }
    catch {
        [Console]::Error.WriteLine("ERROR: Unable to start '$serviceName'. If access was denied, open PowerShell with 'Run as administrator', run Start-Service -Name '$serviceName', then retry npm run dev.")
        exit 1
    }
}

Write-Output "MySQL service '$serviceName' is running."
