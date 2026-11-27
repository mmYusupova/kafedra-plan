<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('kafedra:check-deadlines')->hourly();
