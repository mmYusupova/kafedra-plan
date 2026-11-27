<?php

namespace App\Providers;

use App\Models\Document;
use App\Models\SubjectChoiceGroup;
use App\Models\Task;
use App\Policies\DocumentPolicy;
use App\Policies\SubjectChoicePolicy;
use App\Policies\TaskPolicy;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if (request()->isSecure()) {
            URL::forceScheme('https');
        }

        Gate::policy(SubjectChoiceGroup::class, SubjectChoicePolicy::class);
        Gate::policy(Task::class, TaskPolicy::class);
        Gate::policy(Document::class, DocumentPolicy::class);
    }
}
